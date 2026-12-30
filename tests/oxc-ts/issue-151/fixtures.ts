import type { Fixture } from '../../settings';

const input = `
const a   =   1;
function f() {
  const b    =    2;
  return <div className="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque">{b}</div>;
}
`;

export const fixtures: Fixture[] = [
  {
    name: '(1) range formatting does not throw',
    input,
    // Range formatting is not supported yet (#24), so the input is returned unchanged.
    output: input,
    options: {
      rangeStart: input.indexOf('const b'),
      rangeEnd: input.indexOf('return'),
    },
  },
];
