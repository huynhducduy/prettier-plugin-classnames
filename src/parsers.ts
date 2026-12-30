import type { Parser, Plugin } from 'prettier';
import { format } from 'prettier';
import { parsers as babelParsers } from 'prettier/plugins/babel';
import { parsers as htmlParsers } from 'prettier/plugins/html';
import { parsers as postcssParsers } from 'prettier/plugins/postcss';
import { parsers as typescriptParsers } from 'prettier/plugins/typescript';

import { advancedParse } from './core-parts/parser';
import { parseLineByLineAndReplaceAsync } from './core-parts/processor';
import { type NodeRange, EOL, SPACE } from './core-parts/utils';

/**
 * Key for passing the result of range formatting from the parse of the whole text to the parse of the range text.
 *
 * When range formatting, Prettier parses the whole text to calculate the range, then parses and prints only the range text. It passes the same options object to the first parse and to `calculateRange`, and copies its own properties into the options of the second parse. So a property set on the options in the first parse is visible only to the second parse of the same format call.
 */
const rangeFormattingResultKey = Symbol('rangeFormattingResult');

type RangeFormattingResult = {
  rangeText: string;
  formattedRangeText: string;
};

type OptionsWithRangeFormattingResult = ResolvedOptions & {
  [rangeFormattingResultKey]?: RangeFormattingResult;
};

/**
 * Parsers for which Prettier can find a range to format (see `isSourceElement` in Prettier). For other parsers, Prettier doesn't change the text when range formatting.
 */
const parsersSupportingRangeFormatting: SupportedParserNames[] = [
  'babel',
  'babel-ts',
  'typescript',
  'oxc',
  'oxc-ts',
  'vue',
];

type FormatContext = {
  parserName: SupportedParserNames;
  parser: Parser;
  plugins: Plugin[];
  options: ResolvedOptions;
};

type LocatedRangeFormatResult = {
  formattedText: string;
  /**
   * The range that Prettier formatted, in the input text.
   */
  sourceRange: NodeRange;
  /**
   * The same range, in the formatted text.
   */
  formattedRange: NodeRange;
};

function addIndent(text: string, width = 2) {
  return text
    .split(EOL)
    .map((line) => `${SPACE.repeat(width)}${line}`)
    .join(EOL);
}

function createSecondFormatError(error: unknown) {
  return new Error(
    `The second format failed. This is likely a bug in this plugin. Please file an issue.${
      error instanceof Error ? `${EOL}${addIndent(`Error: ${error.message}`, 4)}` : ''
    }`,
  );
}

async function wrapClassNames(
  formattedText: string,
  { parserName, parser, options }: FormatContext,
  targetRange?: NodeRange,
): Promise<string> {
  const ast = await advancedParse(formattedText, parserName, parser, options);

  return parseLineByLineAndReplaceAsync({
    formattedText,
    ast,
    options: {
      ...options,
      useTabs: options.useTabs ?? false,
    },
    targetRange,
  });
}

/**
 * Formats the given range with Prettier (without this plugin) and finds the range that Prettier actually formatted.
 *
 * Prettier extends the given range to whole statements (or elements) but doesn't expose the result. After calculating the range, it parses the range text with `rangeEnd: Infinity`, so a wrapper of the parser captures that text, and its position in the input text is found from the formatted text.
 *
 * Returns `null` if Prettier formatted nothing (e.g. the parser doesn't support range formatting).
 */
async function formatRangeAndLocate(
  text: string,
  [rangeStart, rangeEnd]: NodeRange,
  { parserName, parser, plugins, options }: FormatContext,
): Promise<LocatedRangeFormatResult | null> {
  if (rangeStart <= 0 && rangeEnd >= text.length) {
    // Prettier doesn't do range formatting for the whole text, so format it as the range would be: without a pragma and a trailing newline.
    const formattedText = (
      await format(text, {
        ...options,
        plugins,
        rangeStart: 0,
        rangeEnd: Number.POSITIVE_INFINITY,
        cursorOffset: -1,
        insertPragma: false,
        endOfLine: 'lf',
      })
    ).trimEnd();

    return {
      formattedText,
      sourceRange: [0, text.length],
      formattedRange: [0, formattedText.length],
    };
  }

  let rangeText: string | undefined;

  const rangeCapturingPlugin: Plugin = {
    parsers: {
      [parserName]: {
        ...parser,
        parse: (textToParse, parserOptions) => {
          // The parse for calculating the range has a finite `rangeEnd`.
          if (rangeText === undefined && parserOptions.rangeEnd === Number.POSITIVE_INFINITY) {
            rangeText = textToParse;
          }

          return parser.parse(textToParse, parserOptions);
        },
      },
    },
  };

  const formattedText = await format(text, {
    ...options,
    plugins: [...plugins, rangeCapturingPlugin],
    rangeStart,
    rangeEnd,
    cursorOffset: -1,
    endOfLine: 'lf',
  });

  if (rangeText === undefined) {
    return null;
  }

  // Like Prettier's `calculateRange`, leading and trailing whitespace of the range is ignored unless the range is whitespace only. The range that Prettier formatted always contains `[start, end]`.
  const textInRange = text.slice(rangeStart, rangeEnd);
  const firstNonWhitespaceIndex = textInRange.search(/\S/);
  const start = rangeStart + Math.max(firstNonWhitespaceIndex, 0);
  const end = firstNonWhitespaceIndex === -1 ? start : rangeStart + textInRange.trimEnd().length;
  const lengthDifference = formattedText.length - text.length;

  for (
    let sourceStart = text.indexOf(rangeText, Math.max(end - rangeText.length, 0));
    sourceStart !== -1 && sourceStart <= start;
    sourceStart = text.indexOf(rangeText, sourceStart + 1)
  ) {
    const sourceEnd = sourceStart + rangeText.length;
    const formattedEnd = sourceEnd + lengthDifference;

    if (
      formattedEnd >= sourceStart &&
      formattedText.startsWith(text.slice(0, sourceStart)) &&
      formattedText.endsWith(text.slice(sourceEnd))
    ) {
      return {
        formattedText,
        sourceRange: [sourceStart, sourceEnd],
        formattedRange: [sourceStart, formattedEnd],
      };
    }
  }

  return null;
}

/**
 * Does the same as the parse for the whole text, but only within the range that Prettier formats, so that text outside the range doesn't change.
 *
 * Prettier formats the range in place (with the indentation of the range), so class names are wrapped with their actual position, and multi-line strings in the range keep their content.
 */
async function formatRangeWithClassNames(
  text: string,
  formatContext: FormatContext,
): Promise<(RangeFormattingResult & { sourceRange: NodeRange }) | null> {
  const { options } = formatContext;
  const firstResult = await formatRangeAndLocate(
    text,
    [Math.max(options.rangeStart, 0), Math.min(options.rangeEnd, text.length)],
    formatContext,
  );

  if (firstResult === null) {
    return null;
  }

  const classNameWrappedText = await wrapClassNames(
    firstResult.formattedText,
    formatContext,
    firstResult.formattedRange,
  );
  let resultText = classNameWrappedText;

  if (classNameWrappedText !== firstResult.formattedText) {
    const [formattedStart, formattedEnd] = firstResult.formattedRange;
    const wrappedRange: NodeRange = [
      formattedStart,
      formattedEnd + classNameWrappedText.length - firstResult.formattedText.length,
    ];

    let secondResult: LocatedRangeFormatResult | null;
    try {
      secondResult = await formatRangeAndLocate(classNameWrappedText, wrappedRange, formatContext);
    } catch (error) {
      throw createSecondFormatError(error);
    }

    // If Prettier extended the range in the second format, text outside the range might change, so the result of the second format is not used.
    if (
      secondResult !== null &&
      secondResult.formattedText !== firstResult.formattedText &&
      secondResult.sourceRange[0] === wrappedRange[0] &&
      secondResult.sourceRange[1] === wrappedRange[1]
    ) {
      resultText = await wrapClassNames(
        secondResult.formattedText,
        formatContext,
        secondResult.formattedRange,
      );
    }
  }

  const [sourceStart, sourceEnd] = firstResult.sourceRange;

  return {
    sourceRange: firstResult.sourceRange,
    rangeText: text.slice(sourceStart, sourceEnd),
    formattedRangeText: resultText.slice(
      sourceStart,
      resultText.length - (text.length - sourceEnd),
    ),
  };
}

function transformParser(
  parserName: SupportedParserNames,
  transformOptions:
    | {
        defaultParser: Parser;
        externalPluginName?: string;
      }
    | {
        defaultParser: null;
        externalPluginName: string;
      },
): Parser {
  const { defaultParser, externalPluginName } = transformOptions;
  let refinedParser = defaultParser;

  return {
    ...(refinedParser ?? {}),
    /**
     * Prettier calls `locStart` and `locEnd` only on the AST returned by this parser (when range formatting and when `cursorOffset` is set), so they must handle these nodes rather than the nodes of the default parser.
     */
    locStart: (node: FormattedTextAST | FormattedRangeAST) => node.range[0],
    locEnd: (node: FormattedTextAST | FormattedRangeAST) => node.range[1],
    // @ts-expect-error
    parse: async (
      text: string,
      options: ResolvedOptions,
    ): Promise<FormattedTextAST | FormattedRangeAST> => {
      const rangeFormattingResult = (options as OptionsWithRangeFormattingResult)[
        rangeFormattingResultKey
      ];

      // This is the parse of the range text, and the range has already been formatted in the parse of the whole text.
      if (rangeFormattingResult?.rangeText === text) {
        return {
          type: 'FormattedText',
          body: rangeFormattingResult.formattedRangeText,
          range: [0, text.length],
        };
      }

      // NOTE: This statement is deprecated and will be removed in version 0.12.0. There are still no plans to support the `markdown` and `mdx` parsers. I just thought it would be better to guide users to override Prettier's configuration rather than branching inside this plugin.
      if (options.parentParser === 'markdown' || options.parentParser === 'mdx') {
        let codeblockStart = '```';
        const codeblockEnd = '```';

        if (options.parser === 'babel') {
          codeblockStart = '```jsx';
        } else if (options.parser === 'typescript') {
          codeblockStart = '```tsx';
        }

        const formattedCodeblock = await format(
          `${codeblockStart}${EOL}${text}${EOL}${codeblockEnd}`,
          {
            ...options,
            plugins: [],
            rangeEnd: Infinity,
            endOfLine: 'lf',
            parser: options.parentParser,
            parentParser: undefined,
          },
        );
        const formattedText = formattedCodeblock
          .trim()
          .slice(`${codeblockStart}${EOL}`.length, -`${EOL}${codeblockEnd}`.length);

        return {
          type: 'FormattedText',
          body: formattedText,
          range: [0, text.length],
        };
      }

      const plugins = options.plugins.filter((plugin) => typeof plugin !== 'string') as Plugin[];

      let externalPlugin: Plugin | undefined;
      let externalParser: Parser | undefined;

      if (externalPluginName) {
        externalPlugin = plugins
          .filter((plugin) =>
            // @ts-expect-error: `name` is presumed to be injected internally by Prettier.
            plugin.name?.includes(externalPluginName),
          )
          .at(0);

        if (!externalPlugin) {
          throw new Error('There is no plugin with the given name.');
        }

        externalParser = externalPlugin.parsers?.[parserName];

        if (refinedParser === null) {
          if (!externalParser) {
            throw new Error('The plugin does not contain a parser.');
          }

          refinedParser = externalParser;
        }
      }

      if (refinedParser === null) {
        throw new Error('Could not find a suitable parser.');
      }

      if (options.rangeStart > 0 || options.rangeEnd < text.length) {
        let rangeFormattingResult: Awaited<ReturnType<typeof formatRangeWithClassNames>> = null;

        if (parsersSupportingRangeFormatting.includes(parserName)) {
          rangeFormattingResult = await formatRangeWithClassNames(text, {
            parserName,
            parser: refinedParser,
            plugins: externalPlugin ? [externalPlugin] : [],
            options,
          });
        } else {
          // Like Prettier, throw syntax errors.
          await advancedParse(text, parserName, refinedParser, options);
        }

        if (rangeFormattingResult === null) {
          // Prettier finds no node in an empty range, so the text is not changed.
          return {
            type: 'FormattedRangeStatement',
            range: [0, 0],
          };
        }

        const { sourceRange, rangeText, formattedRangeText } = rangeFormattingResult;

        (options as OptionsWithRangeFormattingResult)[rangeFormattingResultKey] = {
          rangeText,
          formattedRangeText,
        };

        return {
          type: 'FormattedRangeStatement',
          range: sourceRange,
        };
      }

      const firstFormattedText = await format(text, {
        ...options,
        plugins: externalPlugin ? [externalPlugin] : [],
        endOfLine: 'lf',
      });

      const ast = await advancedParse(firstFormattedText, parserName, refinedParser, options);
      const classNameWrappedText = await parseLineByLineAndReplaceAsync({
        formattedText: firstFormattedText,
        ast,
        options: {
          ...options,
          useTabs: options.useTabs ?? false,
        },
      });

      if (classNameWrappedText === firstFormattedText) {
        return {
          type: 'FormattedText',
          body: classNameWrappedText,
          range: [0, text.length],
        };
      }

      let secondFormattedText: string;
      try {
        secondFormattedText = await format(classNameWrappedText, {
          ...options,
          plugins: externalPlugin ? [externalPlugin] : [],
          endOfLine: 'lf',
          rangeEnd: Infinity,
        });
      } catch (error) {
        throw createSecondFormatError(error);
      }

      if (secondFormattedText === firstFormattedText) {
        return {
          type: 'FormattedText',
          body: classNameWrappedText,
          range: [0, text.length],
        };
      }

      const secondAst = await advancedParse(
        secondFormattedText,
        parserName,
        refinedParser,
        options,
      );
      const classNameSecondWrappedText = await parseLineByLineAndReplaceAsync({
        formattedText: secondFormattedText,
        ast: secondAst,
        options: {
          ...options,
          useTabs: options.useTabs ?? false,
        },
      });

      return {
        type: 'FormattedText',
        body: classNameSecondWrappedText,
        range: [0, text.length],
      };
    },
    astFormat: 'classnames-ast',
  };
}

export const parsers: { [parserName: string]: Parser } = {
  babel: transformParser('babel', {
    defaultParser: babelParsers.babel,
  }),
  'babel-ts': transformParser('babel-ts', {
    defaultParser: babelParsers['babel-ts'],
  }),
  typescript: transformParser('typescript', {
    defaultParser: typescriptParsers.typescript,
  }),
  angular: transformParser('angular', {
    defaultParser: htmlParsers.angular,
  }),
  html: transformParser('html', {
    defaultParser: htmlParsers.html,
  }),
  vue: transformParser('vue', {
    defaultParser: htmlParsers.vue,
  }),
  css: transformParser('css', {
    defaultParser: postcssParsers.css,
  }),
  scss: transformParser('scss', {
    defaultParser: postcssParsers.scss,
  }),
  less: transformParser('less', {
    defaultParser: postcssParsers.less,
  }),
  oxc: transformParser('oxc', {
    defaultParser: null,
    externalPluginName: '@prettier/plugin-oxc',
  }),
  'oxc-ts': transformParser('oxc-ts', {
    defaultParser: null,
    externalPluginName: '@prettier/plugin-oxc',
  }),
  astro: transformParser('astro', {
    defaultParser: null,
    externalPluginName: 'prettier-plugin-astro',
  }),
  svelte: transformParser('svelte', {
    defaultParser: null,
    externalPluginName: 'prettier-plugin-svelte',
  }),
};
