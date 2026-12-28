import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectStatus } from '@training/types';

test('API build output and shared types resolve cleanly', () => {
  assert.equal(ProjectStatus.ACTIVE, 'ACTIVE');
  assert.equal(fs.existsSync(path.resolve('dist/main.js')), true);
});