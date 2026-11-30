import test from 'node:test';
import assert from 'node:assert/strict';
import { automaticMeal, automaticMealNote, campusTime, diningPeriods } from '../js/services/mealSchedule.js';
import { loadFoodPreferences, saveFoodPreferences } from '../js/services/preferences.js';
import { renderMealsWithOptions, renderFilteredList } from '../js/components/menuRenderer.js';

const at = (day, time) => new Date(`2026-11-${day}T${time}:00-06:00`);

test('weekday automatic selection follows opening times, gaps and closing times', () => {
  for (const [time, meal, phase] of [
    ['06:59', 'breakfast', 'upcoming'], ['07:00', 'breakfast', 'serving'],
    ['09:59', 'breakfast', 'serving'], ['10:00', 'lunch', 'upcoming'],
    ['11:00', 'lunch', 'serving'], ['14:00', 'lunch', 'serving'],
    ['15:00', 'dinner', 'upcoming'], ['16:00', 'dinner', 'serving'],
    ['19:00', 'dinner', 'ended'],
  ]) {
    const selected = automaticMeal('combined', at('30', time));
    assert.equal(selected.meal, meal, time);
    assert.equal(selected.phase, phase, time);
  }
  assert.equal(automaticMeal('msc', at('30', '14:00')).meal, 'dinner');
  assert.equal(automaticMeal('zone', at('30', '08:00')).meal, 'lunch');
  assert.equal(automaticMeal('zone', at('30', '11:59')).phase, 'upcoming');
  assert.equal(automaticMeal('zone', at('30', '12:00')).phase, 'serving');
});

test('Friday and weekend services respect each venue schedule', () => {
  assert.equal(automaticMeal('msc', at('27', '08:00')).meal, 'lunch');
  assert.equal(automaticMeal('msc', at('27', '18:00')).phase, 'ended');
  assert.equal(automaticMeal('zone', at('27', '16:00')).meal, 'lunch');
  assert.equal(automaticMeal('zone', at('27', '16:00')).phase, 'ended');
  for (const day of ['28', '29']) {
    assert.equal(automaticMeal('combined', at(day, '08:00')).meal, 'brunch');
    assert.equal(automaticMeal('msc', at(day, '11:00')).phase, 'serving');
    assert.equal(automaticMeal('msc', at(day, '13:00')).meal, 'dinner');
    const zone = automaticMeal('zone', at(day, '12:00'));
    assert.equal(zone.meal, 'brunch');
    assert.equal(zone.phase, 'closed');
    assert.match(automaticMealNote(zone), /venue is closed today/);
  }
  assert.equal(automaticMeal('msc', at('28', '18:00')).phase, 'ended');
  assert.equal(automaticMeal('msc', at('29', '18:00')).phase, 'serving');
  assert.deepEqual(diningPeriods('zone', 0), []);
});

test('campus clock handles UTC day boundaries and daylight saving time', () => {
  assert.equal(campusTime(new Date('2026-12-01T05:59:00Z')).isoDate, '2026-11-30');
  assert.equal(campusTime(new Date('2026-12-01T06:00:00Z')).isoDate, '2026-12-01');
  assert.equal(campusTime(new Date('2026-07-06T12:00:00Z')).minutes, 420);
  assert.equal(automaticMeal('msc', new Date('2026-07-06T12:00:00Z')).meal, 'breakfast');
});

test('brunch renders in both normal and food preference views', () => {
  const payload = ['Brunch', 'Lunch'].map(name => ({name, groups: [{items: [{name: `${name} eggs`, protein: 20}]}]}));
  for (const html of [renderMealsWithOptions(payload, {mealFilters: ['brunch']}).html,
    renderFilteredList([{venue: 'msc', payload}], {mealFilters: ['brunch'], activeFilters: ['highProtein']})]) {
    assert.match(html, /Brunch eggs/);
    assert.doesNotMatch(html, /Lunch eggs/);
  }
});

test('food preferences persist, clear, and ignore meal choices and corrupt storage', () => {
  const original = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value)};
  try {
    assert.deepEqual(loadFoodPreferences(), []);
    saveFoodPreferences(['highProtein', 'noPork', 'dinner', 'auto']);
    assert.deepEqual(loadFoodPreferences(), ['highProtein', 'noPork']);
    assert.equal(store.size, 1);
    assert.equal([...store.values()][0], '["highProtein","noPork"]');
    saveFoodPreferences([]);
    assert.deepEqual(loadFoodPreferences(), []);
    for (const value of ['invalid JSON', '{"healthy":true}', '["lunch","healthy","unknown"]']) {
      store.set('pvamu_food_preferences_v1', value);
      assert.deepEqual(loadFoodPreferences(), value.includes('unknown') ? ['healthy'] : []);
    }
    globalThis.localStorage = {getItem() {throw Error('blocked');}, setItem() {throw Error('blocked');}};
    assert.deepEqual(loadFoodPreferences(), []);
    assert.doesNotThrow(() => saveFoodPreferences(['healthy']));
  } finally {
    if (original === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = original;
  }
});
