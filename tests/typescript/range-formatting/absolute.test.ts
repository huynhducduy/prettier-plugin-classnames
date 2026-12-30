import { thisPlugin, testEach, testRangeEach } from '../../adaptor';
import { baseOptions } from '../../settings';
import { fixtures, unformattedOutsideFixtures } from './fixtures';

const options = {
  ...baseOptions,
  plugins: [thisPlugin],
  parser: 'typescript',
  endingPosition: 'absolute',
};

testRangeEach(fixtures, options);
testEach(unformattedOutsideFixtures, options);
