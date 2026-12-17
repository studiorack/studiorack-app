import { expect, test } from 'vitest';
import { progressText } from '../renderer/lib/progress';

const PACKAGE = { slug: 'org/name', version: '1.0.0' };

test('Install button text follows the install stage', () => {
  expect(progressText(null)).toEqual('Installing...');
  expect(progressText({ ...PACKAGE, stage: 'download', received: 50, total: 200 })).toEqual('Downloading 25%');
  expect(progressText({ ...PACKAGE, stage: 'download' })).toEqual('Installing...');
  expect(progressText({ ...PACKAGE, stage: 'verify' })).toEqual('Verifying...');
  expect(progressText({ ...PACKAGE, stage: 'install' })).toEqual('Installing...');
});
