import assert from 'node:assert/strict';
import test from 'node:test';
import { ProjectStatus, TowerFloorStatus } from '../dist/index.js';

test('ProjectStatus exposes expected lifecycle values', () => {
  assert.deepEqual(Object.values(ProjectStatus), [
    'PLANNING',
    'ACTIVE',
    'COMPLETED',
  ]);
});

test('TowerFloorStatus exposes expected progress states', () => {
  assert.deepEqual(Object.values(TowerFloorStatus), [
    'NOT_STARTED',
    'IN_PROGRESS',
    'COMPLETED',
  ]);
});