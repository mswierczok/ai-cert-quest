import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogue } from '../catalog.js';
import {
  achievements, changeQuest, customQuest, newGame, progress, questRoute, stateOf, validateSave,
} from '../game.js';

test('Marcel starts with the requested story route and 20 XP', () => {
  const data = newGame();
  assert.equal(progress(data).xp, 20);
  assert.equal(progress(data).level, 1);
  assert.deepEqual(questRoute(data).map(quest => quest.id), ['a1', 'o1', 'h1']);
  assert.equal(stateOf(data, 'a1').status, 1);
});

test('finishing pays the remaining XP exactly once and unlocks Level 2', () => {
  const data = newGame();
  assert.equal(changeQuest(data, 'a1', 'finish'), true);
  assert.equal(changeQuest(data, 'a1', 'finish'), false);
  assert.equal(progress(data).xp, 100);
  assert.equal(progress(data).level, 2);
  assert.equal(questRoute(data)[0].id, 'o1');
  assert.equal(achievements(progress(data)).filter(item => item.earned).length, 2);
  assert.equal(changeQuest(data, 'o1', 'start'), true);
  assert.equal(progress(data).xp, 120);
  assert.equal(changeQuest(data, 'o1', 'finish'), true);
  assert.equal(progress(data).xp, 220);
});

test('direct completion, LinkedIn, and undo update the derived progress', () => {
  const data = newGame();
  assert.equal(changeQuest(data, 'o1', 'link'), false);
  assert.equal(changeQuest(data, 'o1', 'finish'), true);
  assert.equal(progress(data).xp, 140);
  assert.equal(changeQuest(data, 'o1', 'link'), true);
  assert.equal(progress(data).linked, 1);
  changeQuest(data, 'o1', 'undo');
  assert.equal(progress(data).xp, 40);
  assert.equal(progress(data).linked, 0);
  changeQuest(data, 'o1', 'undo');
  assert.equal(progress(data).xp, 20);
});

test('prerequisite changes clear dependent progress and trophies', () => {
  const data = newGame();
  assert.equal(changeQuest(data, 'g4', 'finish'), false);
  for (const quest of catalogue.filter(quest => quest.w === 4)) assert.equal(changeQuest(data, quest.id, 'finish'), true);
  assert.equal(progress(data).worldsCleared, 1);
  changeQuest(data, 'g1', 'undo');
  assert.equal(stateOf(data, 'g4').status, 0);
  assert.equal(progress(data).worldsCleared, 0);
});

test('legacy saves migrate custom credentials and strip invalid URLs and states', () => {
  const legacy = newGame();
  const id = 'custom-legacy';
  legacy.custom.push({ id, w: 0, title: '<example>', xp: 80, type: 'Badge', url: 'javascript:alert(1)' });
  legacy.states[id] = { status: 1, linked: true, date: 'invalid' };
  legacy.states.n4 = { status: 1 };
  const migrated = validateSave(JSON.parse(JSON.stringify(legacy)));
  assert.equal(migrated.custom[0].url, '');
  assert.equal(migrated.custom[0].credential, 'badge');
  assert.equal(migrated.custom[0].title, '<example>');
  assert.equal(stateOf(migrated, id).linked, false);
  assert.equal(stateOf(migrated, 'n4').status, 0);
  assert.equal(progress(migrated).xp, 40);
  legacy.custom.push(legacy.custom[0]);
  assert.throws(() => validateSave(legacy), /Doppelte Quest-ID/);
  assert.throws(() => validateSave({ states: [], version: 1, custom: [] }));
  assert.throws(() => customQuest({ id, title: '   ', w: 1, xp: 20 }));
});
