import type { ParserOptions } from 'prettier';

declare global {
  type PrettierBaseOptions = {
    printWidth: number;
    tabWidth: number;
    useTabs: boolean;
    semi: boolean;
    singleQuote: boolean;
    jsxSingleQuote: boolean;
    trailingComma: 'none' | 'es5' | 'all';
    bracketSpacing: boolean;
    bracketSameLine: boolean;
    jsxBracketSameLine: boolean;
    rangeStart: number;
    rangeEnd: number;
    requirePragma: boolean;
    insertPragma: boolean;
    proseWrap: 'always' | 'never' | 'preserve';
    arrowParens: 'avoid' | 'always';
    htmlWhitespaceSensitivity: 'css' | 'strict' | 'ignore';
    endOfLine: 'auto' | 'lf' | 'crlf' | 'cr';
    quoteProps: 'as-needed' | 'consistent' | 'preserve';
    vueIndentScriptAndStyle: boolean;
    embeddedLanguageFormatting: 'auto' | 'off';
    singleAttributePerLine: boolean;
  };

  type ThisPluginOptions = {
    customAttributes: string[];
    customFunctions: string[];
    endingPosition: 'absolute' | 'relative';
    syntaxTransformation: boolean;
    classnamesPrintWidth?: number;
  };

  type ResolvedOptions = ParserOptions & ThisPluginOptions;

  type SupportedParserNames =
    | 'babel'
    | 'babel-ts'
    | 'typescript'
    | 'angular'
    | 'html'
    | 'vue'
    | 'css'
    | 'scss'
    | 'less'
    | 'oxc'
    | 'oxc-ts'
    | 'astro'
    | 'svelte';

  type FormattedTextAST = {
    type: 'FormattedText';
    body: string;
    /**
     * Offsets of the parsed text, that is, the whole text.
     */
    range: [number, number];
  };

  /**
   * Returned by the parse of the whole text when range formatting. Prettier only uses it to calculate the range to format, and never prints it.
   *
   * Prettier treats a node as a candidate for the range only if it is a "source element": for JavaScript parsers, a node whose type ends with `Statement` (among others), for the `vue` parser, a node whose `tag` is not `root`.
   */
  type FormattedRangeAST = {
    type: 'FormattedRangeStatement';
    /**
     * Offsets of the range to format. An empty range means there is nothing to format.
     */
    range: [number, number];
  };
}
