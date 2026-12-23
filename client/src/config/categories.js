// Mirrors server/config/categories.js (the server is the authority for validation).
const n = (key, label, unit) => ({ key, label, unit, type: 'number' });
const t = (key, label, options) => ({ key, label, type: options ? 'select' : 'text', options });
const FUEL = ['Petrol', 'Diesel', 'CNG', 'Hybrid'];
const GEARS = ['Manual', 'Automatic'];
const price = { label: 'Price (₹)', min: 'minPrice', max: 'maxPrice' };
const year = { label: 'Year', min: 'minYear', max: 'maxYear' };
const battery = { label: 'Battery (kWh)', min: 'minBattery', max: 'maxBattery' };
const rangeF = { label: 'Range (km)', min: 'minRange', max: 'maxRange' };
const charging = { label: 'Charging time (hours)', min: 'minCharging', max: 'maxCharging' };

export const CATEGORIES = [
  {
    key: 'cars', title: 'Cars', image: '/images/brand/category-cars.jpg',
    blurb: 'Hatchbacks, sedans, SUVs and luxury cars, new and pre-owned.',
    subLabel: 'Body type', subcategories: ['Hatchback', 'Sedan', 'SUV', 'MUV / MPV', 'Luxury Cars', 'Sports Cars', 'Convertible'],
    specs: [t('fuelType', 'Fuel type', FUEL), t('transmission', 'Transmission', GEARS), t('engine', 'Engine'), t('mileage', 'Mileage (e.g. 18 kmpl)'), n('seatingCapacity', 'Seats'), n('horsepower', 'Horsepower', 'hp')],
    required: ['fuelType', 'transmission'],
    selects: [['fuelType', 'Fuel', FUEL], ['transmission', 'Transmission', GEARS]], ranges: [price, year], model: true,
  },
  {
    key: 'bikes', title: 'Bikes', image: '/images/brand/category-bikes.jpg',
    blurb: 'Sports, cruiser, commuter and adventure bikes, plus scooters.',
    subLabel: 'Bike type', subcategories: ['Sports Bikes', 'Street Bikes', 'Cruiser Bikes', 'Commuter Bikes', 'Adventure Bikes', 'Scooters'],
    specs: [n('engineCc', 'Engine capacity', 'cc'), t('fuelType', 'Fuel type', ['Petrol']), t('transmission', 'Transmission', GEARS), t('mileage', 'Mileage (e.g. 45 kmpl)'), n('horsepower', 'Horsepower', 'hp')],
    required: ['engineCc'],
    selects: [], ranges: [price, { label: 'Engine (cc)', min: 'minCc', max: 'maxCc' }, year], model: true,
  },
  {
    key: 'cycles', title: 'Cycles', image: '/images/brand/category-cycles.jpg',
    blurb: 'Mountain, road, hybrid, city and kids cycles.',
    subLabel: 'Cycle type', subcategories: ['Mountain Bikes', 'Road Bikes', 'Hybrid Cycles', 'City Cycles', 'Kids Cycles', 'Electric Cycles'],
    specs: [t('frameType', 'Frame type', ['Aluminium', 'Carbon', 'Steel', 'Alloy', 'Titanium']), t('wheelSize', 'Wheel size', ['12"', '16"', '20"', '24"', '26"', '27.5"', '29"', '700c']), n('gears', 'Gears')],
    required: ['frameType', 'wheelSize'],
    selects: [['frameType', 'Frame type', ['Aluminium', 'Carbon', 'Steel', 'Alloy', 'Titanium']], ['wheelSize', 'Wheel size', ['12"', '16"', '20"', '24"', '26"', '27.5"', '29"', '700c']]], ranges: [price], model: false,
  },
  {
    key: 'ev-cars', title: 'EV Cars', image: '/images/brand/category-ev-cars.jpg',
    blurb: 'Electric hatchbacks, sedans, SUVs and luxury cars.',
    subLabel: 'Body type', subcategories: ['Electric Hatchbacks', 'Electric Sedans', 'Electric SUVs', 'Electric Luxury Cars'],
    specs: [n('batteryKwh', 'Battery capacity', 'kWh'), n('rangeKm', 'Driving range', 'km'), n('chargingHours', 'Charging time', 'hours'), n('seatingCapacity', 'Seats'), n('horsepower', 'Horsepower', 'hp')],
    required: ['batteryKwh', 'rangeKm', 'chargingHours'],
    selects: [], ranges: [price, battery, rangeF, charging, year], model: true,
  },
  {
    key: 'ev-two-wheelers', title: 'EV Two-Wheelers', image: '/images/brand/category-ev-two-wheelers.jpg',
    blurb: 'Electric scooters, motorcycles and mopeds.',
    subLabel: 'Type', subcategories: ['Electric Scooters', 'Electric Motorcycles', 'Electric Mopeds'],
    specs: [n('batteryKwh', 'Battery capacity', 'kWh'), n('rangeKm', 'Range per charge', 'km'), n('chargingHours', 'Charging time', 'hours'), n('topSpeed', 'Top speed', 'km/h')],
    required: ['batteryKwh', 'rangeKm', 'chargingHours', 'topSpeed'],
    selects: [], ranges: [price, battery, rangeF, charging, { label: 'Top speed (km/h)', min: 'minTopSpeed', max: 'maxTopSpeed' }], model: true,
  },
];

export const getCategory = key => CATEGORIES.find(c => c.key === key);

export function categoryOf(v) {
  if (v.mainCategory) return v.mainCategory;
  if (v.type === 'cycle') return 'cycles';
  const electric = /^ev$/i.test(v.category || '') || /^electric$/i.test(v.specifications?.fuelType || '');
  if (v.type === 'bike') return electric ? 'ev-two-wheelers' : 'bikes';
  return electric ? 'ev-cars' : 'cars';
}

export function specRows(v) {
  const s = v.specifications || {};
  return getCategory(categoryOf(v)).specs
    .filter(f => s[f.key] !== undefined && s[f.key] !== '' && s[f.key] !== null)
    .map(f => [f.label.replace(/ \(e\.g\..*\)/, ''), `${s[f.key]}${f.unit ? ` ${f.unit}` : ''}`]);
}
