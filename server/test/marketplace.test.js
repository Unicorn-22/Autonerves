const test = require('node:test');
const assert = require('node:assert/strict');
const { CATEGORIES, inferCategory, buildVehicleFilter, cleanVehicleInput } = require('../config/categories');
const { parseNearby, geoNearStage } = require('../config/geo');

test('radius: default 100 km, up to 100,000 km, converted to metres, [lng, lat] order', () => {
  const p = parseNearby({ lat: '12.97', lng: '77.59' });
  assert.equal(p.radiusKm, 100);
  const stage = geoNearStage(p).$geoNear;
  assert.equal(stage.maxDistance, 100000);
  assert.deepEqual(stage.near.coordinates, [77.59, 12.97]);
  assert.equal(parseNearby({ lat: 0, lng: 0, radius: 100000 }).radiusKm, 100000);
  for (const bad of [{ lat: 91, lng: 0 }, { lat: '', lng: '' }, { lat: 1, lng: 1, radius: 100001 }, { lat: 1, lng: 1, radius: -5 }, {}]) assert.ok(parseNearby(bad).error);
});

test('legacy records map onto the five categories', () => {
  assert.equal(inferCategory({ type: 'car', category: 'sedan' }), 'cars');
  assert.equal(inferCategory({ type: 'car', category: 'ev' }), 'ev-cars');
  assert.equal(inferCategory({ type: 'bike', category: 'scooty' }), 'bikes');
  assert.equal(inferCategory({ type: 'bike', specifications: { fuelType: 'Electric' } }), 'ev-two-wheelers');
});

const base = { brand: 'B', model: 'M', year: 2024, price: 1000, condition: 'new' };
const sample = { fuelType: 'Petrol', transmission: 'Manual', engineCc: 150, frameType: 'Alloy', wheelSize: '29', batteryKwh: 3, rangeKm: 100, chargingHours: 4, topSpeed: 90 };

test('each category accepts a complete listing and rejects a missing required field', () => {
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    const body = { ...base, mainCategory: key, subCategory: cat.subcategories[0], specifications: sample };
    assert.deepEqual(cleanVehicleInput(body).errors, [], key);
    const missing = { ...body, specifications: { ...sample, [cat.required[0]]: '' } };
    assert.ok(cleanVehicleInput(missing).errors.length, key);
  }
});

test('dealer input cannot set ownership or demo fields', () => {
  const { data } = cleanVehicleInput({ ...base, mainCategory: 'cars', subCategory: 'Sedan', specifications: sample, showroom: 'x', isDemo: false, views: 999, images: ['a'] });
  for (const key of ['showroom', 'isDemo', 'views', 'images']) assert.equal(data[key], undefined);
});

test('legacy listing stays editable without new required fields', () => {
  const legacy = { brand: 'Toyota', model: 'Camry', year: 2020, price: 5, type: 'car', category: 'sedan', specifications: {} };
  assert.deepEqual(cleanVehicleInput({ price: 10, available: false }, legacy).errors, []);
});

test('filters escape regex input and reject non-numbers', () => {
  assert.ok(String(buildVehicleFilter({ brand: '(a+)+' }).$and[0].brand).includes('\\('));
  assert.throws(() => buildVehicleFilter({ minPrice: 'abc' }));
  assert.throws(() => buildVehicleFilter({ showroom: 'nope' }));
  assert.deepEqual(buildVehicleFilter({}), {});
});
