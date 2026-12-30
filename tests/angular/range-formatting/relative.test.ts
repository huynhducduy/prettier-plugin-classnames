import { thisPlugin, testEach } from '../../adaptor';
import { baseOptions } from '../../settings';
import { fixtures } from './fixtures';

const options = {
  ...baseOptions,
  plugins: [thisPlugin],
  parser: 'angular',
  endingPosition: 'relative',
};

testEach(fixtures, options);
