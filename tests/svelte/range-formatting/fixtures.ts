import type { Fixture } from '../../settings';

const input = `
<script>
  let   a   =   1;
</script>

<div>
      <span    class="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque">text</span>
</div>
`;

// NOTE: Prettier finds no range to format with this parser, so the text is not changed.
export const fixtures: Fixture[] = [
  {
    name: '(1) range formatting does not change the text',
    input,
    output: input,
    options: {
      rangeStart: input.indexOf('<span'),
      rangeEnd: input.indexOf('<span') + 5,
    },
  },
];
