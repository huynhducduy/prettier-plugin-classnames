import type { Fixture } from '../../settings';

const input = `
<template>
  <section>
    <div>
          <span   class="lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque" :class="['lorem ipsum dolor sit amet consectetur adipiscing elit proin ex massa hendrerit eu posuere eu volutpat id neque pellentesque']">text</span>
    </div>
  </section>
</template>

<script setup>
const   a   =   1;
</script>
`;

// NOTE: For the `vue` parser, Prettier always formats the whole text when range formatting, and removes the trailing newline.
export const fixtures: Omit<Fixture, 'output'>[] = [
  {
    name: '(1) range in a nested element',
    input,
    options: {
      rangeStart: input.indexOf('<span') + 1,
      rangeEnd: input.indexOf('<span') + 4,
    },
  },
];
