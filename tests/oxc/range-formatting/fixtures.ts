import type { Fixture } from '../../settings';

// NOTE: Except for the range, these inputs are already formatted, so formatting the range gives the same result as formatting the whole text.

const jsxInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function Card({ active }) {
  if (active) {
    return (
      <section>
        <div>
          <span   className="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque">text</span>
        </div>
      </section>
    );
  }

  return null;
}
`;

const customFunctionInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function List({ items }) {
  return items.map((item) => {
    if (item.visible) {
      const className = cn("lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque", item.active && "lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque");

      return <li className={className}>{item.label}</li>;
    }

    return null;
  });
}
`;

const templateLiteralInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function Button({ active }) {
  if (active) {
    return (
      <div>
        <button className={\`lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa \${active ? "lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque" : ""}\`}>text</button>
      </div>
    );
  }

  return null;
}
`;

const multiLineStringInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function Note() {
  if (true) {
    const message =   \`first line
      second line
  third line\`;
    return <p className="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque">{message}</p>;
  }

  return null;
}
`;

const commentInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function Card() {
  if (true) {
    // leading comment
    return (
      <section>
        {/* comment */}
        <div
          // line comment
          className="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque"   >text</div>
      </section>
    );
  }

  return null;
}
`;

const noClassNameInput = `//-----------------------------------------------------------------------------| printWidth=80 (in snapshot)
export function f(a) {
  if (a) {
    const   b   =   {   c:  1 };
    return b;
  }

  return null;
}
`;

const wholeTextInput = jsxInput.slice(jsxInput.indexOf('export'));

export const fixtures: Omit<Fixture, 'output'>[] = [
  {
    name: '(1) JSX attribute nested in several levels',
    input: jsxInput,
    options: {
      rangeStart: jsxInput.indexOf('<span') + 1,
      rangeEnd: jsxInput.indexOf('<span') + 4,
    },
  },
  {
    name: '(2) custom function in a callback',
    input: customFunctionInput,
    options: {
      customFunctions: ['cn'],
      rangeStart: customFunctionInput.indexOf('const className'),
      rangeEnd: customFunctionInput.indexOf('const className') + 5,
    },
  },
  {
    name: '(3) template literal with an expression',
    input: templateLiteralInput,
    options: {
      rangeStart: templateLiteralInput.indexOf('<button'),
      rangeEnd: templateLiteralInput.indexOf('<button') + 7,
    },
  },
  {
    name: '(4) multi-line string and multiple statements in the range',
    input: multiLineStringInput,
    options: {
      rangeStart: multiLineStringInput.indexOf('const message'),
      rangeEnd: multiLineStringInput.indexOf('<p'),
    },
  },
  {
    name: '(5) range in the middle of a class name',
    input: jsxInput,
    options: {
      rangeStart: jsxInput.indexOf('consectetur') + 3,
      rangeEnd: jsxInput.indexOf('consectetur') + 5,
    },
  },
  {
    name: '(6) range covering the whole text',
    input: wholeTextInput,
    options: {
      rangeStart: 0,
      rangeEnd: wholeTextInput.length - 1,
    },
  },
  {
    name: '(7) whitespace-only range',
    input: jsxInput,
    options: {
      rangeStart: jsxInput.indexOf('<span') - 4,
      rangeEnd: jsxInput.indexOf('<span') - 2,
    },
  },
  {
    name: '(8) comments',
    input: commentInput,
    options: {
      rangeStart: commentInput.indexOf('className'),
      rangeEnd: commentInput.indexOf('className') + 9,
    },
  },
  {
    name: '(9) CRLF',
    input: jsxInput.replace(/\n/g, '\r\n'),
    options: {
      endOfLine: 'crlf',
      rangeStart: jsxInput.replace(/\n/g, '\r\n').indexOf('<span') + 1,
      rangeEnd: jsxInput.replace(/\n/g, '\r\n').indexOf('<span') + 4,
    },
  },
  {
    name: '(10) cursor offset',
    input: jsxInput,
    options: {
      cursorOffset: jsxInput.indexOf('>text<') + 3,
      rangeStart: jsxInput.indexOf('<span') + 1,
      rangeEnd: jsxInput.indexOf('<span') + 4,
    },
  },
  {
    name: '(11) no class name in the range',
    input: noClassNameInput,
    options: {
      rangeStart: noClassNameInput.indexOf('const'),
      rangeEnd: noClassNameInput.indexOf('return b;'),
    },
  },
];

const unformattedInput = `
const   a   =   1;
function f() {
      const   b   =   <div className="lorem ipsum">{a}</div>;
  return    b;
}
`;

const unformattedInputWithoutClassName = `
const   a   =   1;
function f() {
      const   b   =   [  a  ,  a  ];
  return    b;
}
`;

// NOTE: Text outside the range is not formatted. Without class names to wrap, the output is the same as Prettier's own range formatting.
export const unformattedOutsideFixtures: Fixture[] = [
  {
    name: '(12) text outside the range is not changed',
    input: unformattedInput,
    output: `
const   a   =   1;
function f() {
      const b = <div className="lorem ipsum">{a}</div>;
  return    b;
}
`,
    options: {
      rangeStart: unformattedInput.indexOf('const   b'),
      rangeEnd: unformattedInput.indexOf('const   b') + 5,
    },
  },
  {
    name: '(13) same as Prettier without class names',
    input: unformattedInputWithoutClassName,
    output: `
const   a   =   1;
function f() {
      const b = [a, a];
  return    b;
}
`,
    options: {
      rangeStart: unformattedInputWithoutClassName.indexOf('const   b'),
      rangeEnd: unformattedInputWithoutClassName.indexOf('const   b') + 5,
    },
  },
];
