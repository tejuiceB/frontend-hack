import assert from 'node:assert/strict';
import test from 'node:test';
import { gridColumns } from '../features/admin/adminLayout.ts';

test('admin tabs wrap to available content width and accommodate enlarged text', () => {
  assert.equal(gridColumns(280, 1, 102, 5), 2);
  assert.equal(gridColumns(680, 1, 102, 5), 5);
  assert.equal(gridColumns(280, 2, 102, 5), 1);
});

test('agent metrics switch between one, two and three readable columns including gaps', () => {
  assert.equal(gridColumns(0, 1, 106, 3), 1);
  assert.equal(gridColumns(318, 1, 106, 3), 2);
  assert.equal(gridColumns(334, 1, 106, 3), 3);
  assert.equal(gridColumns(318, 1.6, 106, 3), 1);
});
