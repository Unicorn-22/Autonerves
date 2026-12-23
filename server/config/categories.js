// Single source of truth for marketplace categories. Pure module (no dependencies) so it can be unit-tested.
// The client mirrors this in client/src/config/categories.js.
const CATEGORIES = {
  cars: {
    type: 'car', electric: false,
    subcategories: ['Hatchback', 'Sedan', 'SUV', 'MUV / MPV', 'Luxury Cars', 'Sports Cars', 'Convertible'],
    specs: { fuelType: 'string', transmission: 'string', engine: 'string', mileage: 'string', mileageValue: 'number', seatingCapacity: 'number', horsepower: 'number' },
    required: ['fuelType', 'transmission'],
  },
  bikes: {
    type: 'bike', electric: false,
    subcategories: ['Sports Bikes', 'Street Bikes', 'Cruiser Bikes', 'Commuter Bikes', 'Adventure Bikes', 'Scooters'],
    specs: { engineCc: 'number', fuelType: 'string', transmission: 'string', mileage: 'string', mileageValue: 'number', horsepower: 'number' },
    required: ['engineCc'],
  },
  cycles: {
    type: 'cycle', electric: false,
    subcategories: ['Mountain Bikes', 'Road Bikes', 'Hybrid Cycles', 'City Cycles', 'Kids Cycles', 'Electric Cycles'],
    specs: { frameType: 'string', wheelSize: 'string', gears: 'number' },
    required: ['frameType', 'wheelSize'],
  },
  'ev-cars': {
    type: 'car', electric: true,
    subcategories: ['Electric Hatchbacks', 'Electric Sedans', 'Electric SUVs', 'Electric Luxury Cars'],
    specs: { batteryKwh: 'number', rangeKm: 'number', chargingHours: 'number', seatingCapacity: 'number', horsepower: 'number' },
    required: ['batteryKwh', 'rangeKm', 'chargingHours'],
  },
  'ev-two-wheelers': {
    type: 'bike', electric: true,
    subcategories: ['Electric Scooters', 'Electric Motorcycles', 'Electric Mopeds'],
    specs: { batteryKwh: 'number', rangeKm: 'number', chargingHours: 'number', topSpeed: 'number' },
    required: ['batteryKwh', 'rangeKm', 'chargingHours', 'topSpeed'],
  },
};
const LEGACY_SPECS = ['colors', 'features', 'torque', 'range', 'infotainment'];
const escapeRegex = value => String(value).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const first = v => (Array.isArray(v) ? v[v.length - 1] : v);
const toNumber = v => (v === '' || v === null || v === undefined ? undefined : Number(v));

// Matches records of a category, including records saved before mainCategory existed (no data migration needed).
function categoryMatch(key) {
  const cat = CATEGORIES[key];
  if (!cat) return null;
  if (cat.type === 'cycle') return { mainCategory: key };
  const electric = [{ category: /^ev$/i }, { 'specifications.fuelType': /^electric$/i }];
  return { $or: [
    { mainCategory: key },
    { mainCategory: { $in: [null, ''] }, type: cat.type, ...(cat.electric ? { $or: electric } : { $nor: electric }) },
  ] };
}

// JS twin of categoryMatch, used when editing a legacy record.
function inferCategory(v) {
  if (v.mainCategory) return v.mainCategory;
  if (v.type === 'cycle') return 'cycles';
  const electric = /^ev$/i.test(v.category || '') || /^electric$/i.test(v.specifications?.fuelType || '');
  if (v.type === 'bike') return electric ? 'ev-two-wheelers' : 'bikes';
  return electric ? 'ev-cars' : 'cars';
}

class FilterError extends Error {}

function range(query, minKey, maxKey) {
  const out = {};
  for (const [key, op] of [[minKey, '$gte'], [maxKey, '$lte']]) {
    const raw = first(query[key]);
    if (raw === undefined || raw === '') continue;
    const n = Number(raw);
    if (!Number.isFinite(n)) throw new FilterError(`Invalid ${key} filter.`);
    out[op] = n;
  }
  return Object.keys(out).length ? out : null;
}

function buildVehicleFilter(query = {}) {
  const and = [];
  const get = key => { const v = first(query[key]); return v === undefined || v === null || v === '' ? undefined : String(v); };
  const like = (field, key, exact) => { const v = get(key); if (v) and.push({ [field]: new RegExp(exact ? `^${escapeRegex(v)}$` : escapeRegex(v), 'i') }); };
  const between = (field, min, max) => { const r = range(query, min, max); if (r) and.push({ [field]: r }); };

  const category = get('category');
  if (category && category !== 'all') {
    const legacyAlias = { car: 'cars', bike: 'bikes' }[category] || category;
    const match = categoryMatch(legacyAlias);
    if (match) and.push(match);
    else if (category === 'ev') and.push({ $or: [categoryMatch('ev-cars'), categoryMatch('ev-two-wheelers')] });
    else and.push({ category: new RegExp(`^${escapeRegex(category)}$`, 'i') });
  }
  const type = get('type');
  if (type && type !== 'all') and.push({ type });
  const showroom = get('showroom');
  if (showroom) {
    if (!/^[a-f0-9]{24}$/i.test(showroom)) throw new FilterError('Invalid showroom filter.');
    and.push({ showroom });
  }
  const condition = get('condition');
  if (condition) and.push({ condition });
  const sub = get('subCategory');
  if (sub) and.push({ $or: [{ subCategory: sub }, { bodyType: new RegExp(`^${escapeRegex(sub)}$`, 'i') }] });
  like('brand', 'brand'); like('model', 'model');
  like('bodyType', 'bodyType');
  like('specifications.fuelType', 'fuelType', true);
  like('specifications.transmission', 'transmission');
  like('specifications.frameType', 'frameType');
  like('specifications.wheelSize', 'wheelSize', true);
  between('price', 'minPrice', 'maxPrice');
  between('year', 'minYear', 'maxYear');
  between('specifications.mileageValue', 'minMileage', 'maxMileage');
  between('specifications.seatingCapacity', 'minSeats', 'maxSeats');
  between('specifications.horsepower', 'minHp', 'maxHp');
  between('specifications.engineCc', 'minCc', 'maxCc');
  between('specifications.batteryKwh', 'minBattery', 'maxBattery');
  between('specifications.rangeKm', 'minRange', 'maxRange');
  between('specifications.chargingHours', 'minCharging', 'maxCharging');
  between('specifications.topSpeed', 'minTopSpeed', 'maxTopSpeed');
  const q = get('query') || get('q');
  if (q) { const re = new RegExp(escapeRegex(q), 'i'); and.push({ $or: [{ brand: re }, { model: re }, { description: re }] }); }
  return and.length ? { $and: and } : {};
}

const FIELDS = ['brand', 'model', 'year', 'price', 'variant', 'bodyType', 'subCategory', 'condition', 'kmDriven', 'description', 'available', 'source', 'sourceUpdatedAt', 'priceOnRoad', 'safetyRating', 'airbags', 'abs', 'esp'];

// Whitelists dealer input and validates it for the chosen category. `existing` is set on edits.
function cleanVehicleInput(body = {}, existing = null) {
  const merged = existing ? { ...existing, specifications: { ...existing.specifications } } : {};
  const data = {};
  for (const key of FIELDS) if (body[key] !== undefined) data[key] = body[key];
  const mainCategory = body.mainCategory || (existing ? inferCategory(existing) : null);
  const cat = CATEGORIES[mainCategory];
  const errors = [];
  if (!cat) return { errors: ['Choose a vehicle category.'], data };
  data.mainCategory = mainCategory;
  data.type = cat.type;
  // Keep the legacy `category` field consistent for older queries.
  if (cat.electric) data.category = 'ev';
  else if (existing && /^ev$/i.test(existing.category || '')) data.category = '';

  const specs = { ...(merged.specifications || {}) };
  if (body.specifications && typeof body.specifications === 'object') {
    for (const [key, kind] of Object.entries(cat.specs)) {
      if (body.specifications[key] === undefined) continue;
      const raw = body.specifications[key];
      if (kind === 'number') {
        const n = toNumber(raw);
        if (n !== undefined && (!Number.isFinite(n) || n < 0)) errors.push(`${key} must be a positive number.`);
        else specs[key] = n;
      } else specs[key] = String(raw).slice(0, 120).trim();
    }
    for (const key of LEGACY_SPECS) if (body.specifications[key] !== undefined) specs[key] = body.specifications[key];
  }
  if (cat.electric) specs.fuelType = 'Electric';
  data.specifications = specs;

  const value = key => (data[key] !== undefined ? data[key] : merged[key]);
  for (const key of ['brand', 'model']) if (!String(value(key) || '').trim()) errors.push(`${key} is required.`);
  const price = Number(value('price'));
  if (!(price > 0)) errors.push('price must be greater than 0.');
  const year = Number(value('year'));
  if (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1) errors.push('year is invalid.');
  if (data.condition && !['new', 'used'].includes(data.condition)) errors.push('condition must be new or used.');
  if (data.subCategory && !cat.subcategories.includes(data.subCategory)) errors.push('subcategory does not belong to this category.');
  // Required fields are enforced for new listings and category changes; legacy records stay editable (price, availability).
  const categoryChanged = existing && inferCategory(existing) !== mainCategory;
  if (!existing || categoryChanged) {
    if (!data.subCategory) errors.push('subCategory is required.');
    if (!data.condition) errors.push('condition is required.');
    for (const key of cat.required) if (specs[key] === undefined || specs[key] === '') errors.push(`${key} is required.`);
  }
  if (data.kmDriven === '') delete data.kmDriven;
  if (data.priceOnRoad === '') delete data.priceOnRoad;
  if (data.sourceUpdatedAt === '') delete data.sourceUpdatedAt;
  return { errors, data };
}

module.exports = { CATEGORIES, categoryMatch, inferCategory, buildVehicleFilter, cleanVehicleInput, escapeRegex, FilterError };
