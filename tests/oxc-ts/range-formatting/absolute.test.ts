import { thisPlugin, testEach, testRangeEach } from '../../adaptor';
import { baseOptions } from '../../settings';
import { fixtures, unformattedOutsideFixtures } from './fixtures';

const options = {
  ...baseOptions,
  plugins: ['@prettier/plugin-oxc', thisPlugin],
  parser: 'oxc-ts',
  endingPosition: 'absolute',
};

testRangeEach(fixtures, options);
testEach(unformattedOutsideFixtures, options);
