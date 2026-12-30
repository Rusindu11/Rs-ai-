import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Economy, START_MONEY, CLOTHING } from '../src/sim/economy.js';
import { serializeSave, parseSave, SAVE_VERSION } from '../src/sim/save.js';
import { VEHICLES } from '../src/sim/vehicles.js';

test('starting money and starter clothing', () => {
  const e = new Economy();
  assert.equal(e.money, START_MONEY);
  assert.equal(e.outfit().id, 'hoodie_black');
});

test('cannot spend more than you have', () => {
  const e = new Economy({ money: 100 });
  assert.equal(e.spend(500), false);
  assert.equal(e.money, 100);
});

test('buying clothing charges once and then equips for free', () => {
  const e = new Economy({ money: 5000 });
  const item = CLOTHING.find((c) => c.id === 'tee_white');
  assert.equal(e.buyClothing('tee_white').ok, true);
  assert.equal(e.money, 5000 - item.price);
  assert.equal(e.buyClothing('tee_white').reason, 'equipped');
  assert.equal(e.money, 5000 - item.price);
});

test('vehicle purchase checks ownership and funds', () => {
  const e = new Economy({ money: 1000 });
  assert.equal(e.buyVehicle('sedan', new Set()).reason, 'funds');
  const rich = new Economy({ money: 1e6 });
  assert.equal(rich.buyVehicle('sedan', new Set(['sedan'])).reason, 'owned');
  assert.equal(rich.buyVehicle('sedan', new Set()).ok, true);
  assert.equal(rich.money, 1e6 - VEHICLES.sedan.price);
});

test('repair and refuel costs scale with damage', () => {
  const e = new Economy();
  assert.equal(e.repairCost(0), 0);
  assert.ok(e.repairCost(50) > e.repairCost(10));
});

test('save round trip validates and rejects bad data', () => {
  const text = serializeSave({ player: { x: 1, z: 2 }, vehicles: [], money: 10 });
  const back = parseSave(text);
  assert.equal(back.version, SAVE_VERSION);
  assert.equal(back.money, 10);
  assert.equal(parseSave('not json'), null);
  assert.equal(parseSave(JSON.stringify({ version: 99, player: {}, vehicles: [], money: 1 })), null);
  assert.equal(parseSave(JSON.stringify({ version: SAVE_VERSION, player: { x: 'a' }, vehicles: [], money: 1 })), null);
});
