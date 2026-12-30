import type { Fixture } from '../../settings';

const input = `
.a   {
      @apply lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque;
}
`;

// NOTE: Prettier finds no range to format with this parser, so the text is not changed.
export const fixtures: Fixture[] = [
  {
    name: '(1) range formatting does not change the text',
    input,
    output: input,
    options: {
      rangeStart: input.indexOf('@apply'),
      rangeEnd: input.indexOf('@apply') + 5,
    },
  },
];
