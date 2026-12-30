import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLayout, poiPosition, POI_DEFS, BUILD_MARGIN, GRID, SEA_X, BOUNDS,
} from '../src/sim/layout.js';

const layout = buildLayout(2026);

test('grid has 25 nodes and every neighbour pair has two directed edges', () => {
  assert.equal(layout.nodes.length, 25);
  // 5x5 grid: 2 * 5 * 4 horizontal and vertical pairs, each in both directions.
  assert.equal(layout.edges.length, 2 * (5 * 4) * 2);
});

test('every node has at least one outgoing edge', () => {
  for (const n of layout.nodes) assert.ok(layout.outgoing[n.id].length >= 2, n.id);
});

test('no building intrudes into a road corridor', () => {
  for (const b of layout.buildings) {
    const nearRoadZ = GRID.some((g) => b.z0 < g + BUILD_MARGIN && b.z1 > g - BUILD_MARGIN);
    const nearRoadX = GRID.some((g) => b.x0 < g + BUILD_MARGIN && b.x1 > g - BUILD_MARGIN);
    assert.ok(!(nearRoadZ && nearRoadX), `${b.id} overlaps road intersection`);
    assert.ok(!nearRoadZ || !nearRoadX, `${b.id} overlaps a road`);
  }
});

test('all POIs are inside the bounds and not in the sea', () => {
  for (const p of POI_DEFS) {
    const pos = poiPosition(p.id);
    assert.ok(pos.x >= BOUNDS.minX && pos.x <= BOUNDS.maxX, p.id);
    assert.ok(pos.z >= BOUNDS.minZ && pos.z <= BOUNDS.maxZ, p.id);
    assert.ok(pos.x < SEA_X, p.id);
  }
});

test('layout is deterministic for a seed', () => {
  const a = buildLayout(7), b = buildLayout(7);
  assert.equal(a.buildings.length, b.buildings.length);
  assert.deepEqual(a.buildings[5], b.buildings[5]);
});
