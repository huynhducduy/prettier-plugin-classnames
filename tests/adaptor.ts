import type { Plugin } from 'prettier';
import { format, formatWithCursor } from 'prettier';
import { describe, expect, onTestFailed, test } from 'vitest';

import * as thisPlugin from '@/index';

import type { Fixture } from './settings';

export { thisPlugin };

export function testEach(
  fixtures: Fixture[],
  options: PrettierBaseOptions & { plugins: (string | Plugin)[] },
) {
  describe.each(fixtures)('$name', async ({ input, output, options: fixtureOptions }) => {
    const fixedOptions = {
      ...options,
      ...(fixtureOptions ?? {}),
    };
    const formattedText = await format(input, fixedOptions);

    test('expectation', () => {
      expect(formattedText).toBe(output);
    });

    test.runIf(formattedText === output)('consistency', async () => {
      const doubleFormattedText = await format(formattedText, fixedOptions);

      expect(doubleFormattedText).toBe(formattedText);
    });
  });
}

export function testSnapshotEach(
  fixtures: Omit<Fixture, 'output'>[],
  options: PrettierBaseOptions & { plugins: (string | Plugin)[] },
) {
  describe.each(fixtures)('$name', async ({ input, options: fixtureOptions }) => {
    const fixedOptions = {
      ...options,
      ...(fixtureOptions ?? {}),
    };
    const formattedText = await format(input, fixedOptions);
    let skipSecondTest = false;

    test('expectation', () => {
      onTestFailed(() => {
        skipSecondTest = true;
      });

      expect(formattedText).toMatchSnapshot();
    });

    test('consistency', async ({ skip }) => {
      if (skipSecondTest) {
        skip();
      }

      const doubleFormattedText = await format(formattedText, fixedOptions);

      expect(doubleFormattedText).toBe(formattedText);
    });
  });
}

/**
 * For range formatting. In each fixture, everything except the range should already be formatted, so that formatting the range gives the same result as formatting the whole text.
 */
export function testRangeEach(
  fixtures: Omit<Fixture, 'output'>[],
  options: PrettierBaseOptions & { plugins: (string | Plugin)[] },
) {
  describe.each(fixtures)('$name', async ({ input, options: fixtureOptions }) => {
    const fixedOptions = {
      ...options,
      ...(fixtureOptions ?? {}),
    };
    const { formatted: formattedText, cursorOffset } = await formatWithCursor(input, {
      ...fixedOptions,
      cursorOffset: fixedOptions.cursorOffset ?? -1,
    });
    const wholeFormatResult = await formatWithCursor(input, {
      ...fixedOptions,
      cursorOffset: fixedOptions.cursorOffset ?? -1,
      rangeStart: 0,
      rangeEnd: Number.POSITIVE_INFINITY,
    });
    let skipSecondTest = false;

    test('expectation', () => {
      onTestFailed(() => {
        skipSecondTest = true;
      });

      expect(formattedText).toMatchSnapshot();
    });

    test('same as formatting the whole text', () => {
      expect(formattedText).toBe(wholeFormatResult.formatted);
      expect(cursorOffset).toBe(wholeFormatResult.cursorOffset);
    });

    test('consistency', async ({ skip }) => {
      if (skipSecondTest) {
        skip();
      }

      const doubleFormattedText = await format(formattedText, fixedOptions);

      expect(doubleFormattedText).toBe(formattedText);
    });
  });
}
