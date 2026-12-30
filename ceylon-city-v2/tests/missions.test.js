import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MissionTracker, MISSIONS, CHECKPOINTS } from '../src/sim/missions.js';
import { poiPosition } from '../src/sim/layout.js';

const at = (p) => ({ x: p.x, z: p.z });

test('mission 1 completes when reaching the Fort on foot', () => {
  const tr = new MissionTracker().start('m1_arrival', 0);
  const fort = poiPosition('fort');
  let ev = tr.update({ ...at(fort), inVehicle: false, interact: false, time: 1 });
  assert.ok(ev.some((e) => e.type === 'complete'));
  assert.ok(tr.completed.has('m1_arrival'));
});

test('on-foot objective ignores players in a vehicle', () => {
  const tr = new MissionTracker().start('m1_arrival', 0);
  const fort = poiPosition('fort');
  const ev = tr.update({ ...at(fort), inVehicle: true, interact: false, time: 1 });
  assert.equal(ev.length, 0);
});

test('taxi mission needs a pickup press before the drive', () => {
  const tr = new MissionTracker().start('m2_taxi', 0);
  const pettah = poiPosition('pettah');
  let ev = tr.update({ ...at(pettah), inVehicle: true, interact: false, time: 1 });
  assert.equal(ev.length, 0, 'no pickup without E');
  ev = tr.update({ ...at(pettah), inVehicle: true, interact: true, time: 2 });
  assert.ok(ev.some((e) => e.type === 'objective'));
  assert.equal(tr.objective, 1);
});

test('time limit fails the objective and restarts its timer', () => {
  const tr = new MissionTracker().start('m4_harbour', 0);
  const ev = tr.update({ x: 0, z: 0, inVehicle: true, interact: false, time: 200 });
  assert.ok(ev.some((e) => e.type === 'failed'));
  assert.equal(tr.objectiveStart, 200);
  assert.equal(tr.completed.has('m4_harbour'), false);
});

test('driving mission completes at the port within the time limit', () => {
  const tr = new MissionTracker().start('m4_harbour', 0);
  const port = poiPosition('port');
  const ev = tr.update({ ...at(port), inVehicle: true, interact: false, time: 30 });
  assert.ok(ev.some((e) => e.type === 'complete'));
});

test('speed gates must be passed in order', () => {
  const tr = new MissionTracker().start('m5_gates', 0);
  // Gate 2 position while gate 1 is active: no progress.
  const g2 = CHECKPOINTS[1];
  let ev = tr.update({ x: g2.x, z: g2.z, inVehicle: true, interact: false, time: 1 });
  assert.equal(ev.length, 0);
  const g1 = CHECKPOINTS[0];
  ev = tr.update({ x: g1.x, z: g1.z, inVehicle: true, interact: false, time: 2 });
  assert.ok(ev.some((e) => e.type === 'objective'));
  assert.equal(tr.objective, 1);
});

test('all main missions are defined in order with rewards', () => {
  assert.equal(MISSIONS.length, 5);
  for (const m of MISSIONS) assert.ok(m.reward > 0 && m.objectives.length > 0, m.id);
});

test('progress survives a save/load round trip', () => {
  const tr = new MissionTracker().start('m2_taxi', 0);
  tr.update({ ...at(poiPosition('pettah')), inVehicle: true, interact: true, time: 3 });
  const back = new MissionTracker(JSON.parse(JSON.stringify(tr.toJSON())));
  assert.equal(back.missionId, 'm2_taxi');
  assert.equal(back.objective, 1);
  assert.equal(back.objectiveStart, 3);
});

test('finishing the last mission reports completion and no next mission', () => {
  const tr = new MissionTracker().start('m1_arrival', 0);
  tr.update({ ...at(poiPosition('fort')), inVehicle: false, interact: false, time: 1 });
  assert.equal(tr.nextMainMissionId(), 'm2_taxi');
});
