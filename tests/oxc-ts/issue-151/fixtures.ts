import type { Fixture } from '../../settings';

const input = `
const a   =   1;
function f() {
  const b    =    2;
  return <div className="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque">{b}</div>;
}
`;

export const fixtures: Omit<Fixture, 'output'>[] = [
  {
    name: '(1) range without class names',
    input,
    options: {
      rangeStart: input.indexOf('const b'),
      rangeEnd: input.indexOf('const b') + 7,
    },
  },
  {
    name: '(2) range with a class name',
    input,
    options: {
      rangeStart: input.indexOf('return'),
      rangeEnd: input.indexOf('return') + 6,
    },
  },
];
