import { thisPlugin, testEach, testRangeEach } from '../../adaptor';
import { baseOptions } from '../../settings';
import { fixtures, unformattedOutsideFixtures } from './fixtures';

const options = {
  ...baseOptions,
  plugins: ['@prettier/plugin-oxc', thisPlugin],
  parser: 'oxc',
  endingPosition: 'relative',
};

testRangeEach(fixtures, options);
testEach(unformattedOutsideFixtures, options);
