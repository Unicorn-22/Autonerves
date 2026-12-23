const Vehicle = require('../models/Vehicle');
const Showroom = require('../models/Showroom');
const ShowroomInventory = require('../models/ShowroomInventory');
const CarVariant = require('../models/CarVariant');
const ActivityLog = require('../models/ActivityLog');
const SearchHistory = require('../models/SearchHistory');
const Favourite = require('../models/Favourite');
const { buildVehicleFilter, cleanVehicleInput, FilterError } = require('../config/categories');
const { parseNearby, geoNearStage } = require('../config/geo');
const { removeUpload } = require('../middleware/upload');

const SORTS = { priceAsc: { price: 1 }, priceDesc: { price: -1 }, latest: { year: -1, createdAt: -1 }, mostViewed: { views: -1 } };
const CARD_SHOWROOM = 'name address city phone email location isDemo logo';

const fail = (res, error, where) => {
  if (error instanceof FilterError) return res.status(400).json({ message: error.message });
  if (error.name === 'CastError') return res.status(404).json({ message: 'Not found' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
  console.error(`Error in ${where}:`, error.message);
  return res.status(500).json({ message: 'Server error' });
};

const canManage = (user, showroomId) => user.role === 'admin' || (user.role === 'dealer' && user.showroom && String(user.showroom) === String(showroomId));

exports.getAllVehicles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const filter = buildVehicleFilter(req.query);
    const [vehicles, total] = await Promise.all([
      Vehicle.find(filter).populate('showroom', CARD_SHOWROOM).sort(SORTS[req.query.sort] || { createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Vehicle.countDocuments(filter),
    ]);

    if (req.header('x-analytics-consent') === 'yes' && Object.keys(req.query).some(key => !['page', 'limit', 'sort'].includes(key))) {
      const sessionId = req.header('x-session-id')?.slice(0, 128) || null;
      const events = vehicles.map(item => ({ eventType: 'car_searched', car: item._id, showroom: item.showroom?._id || null, user: req.user?._id || null, sessionId }));
      if (events.length) ActivityLog.insertMany(events, { ordered: false }).catch(() => {});
      SearchHistory.create({ user: req.user?._id || null, sessionId, query: '', filters: req.query, resultCount: total }).catch(() => {});
    }
    res.set('Cache-Control', 'no-store');
    res.json({ vehicles, total, totalPages: Math.ceil(total / limit), currentPage: page });
  } catch (error) { fail(res, error, 'getAllVehicles'); }
};

exports.getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('showroom');
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) { fail(res, error, 'getVehicleById'); }
};

// Kept for existing callers: returns a plain array, optionally restricted to showrooms within `radius` km.
exports.searchVehicles = async (req, res) => {
  try {
    const filter = buildVehicleFilter(req.query);
    if (req.query.excludeId && /^[a-f0-9]{24}$/i.test(req.query.excludeId)) filter._id = { $ne: req.query.excludeId };
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 50));
    let distances = null;
    if (req.query.lat !== undefined && req.query.lng !== undefined) {
      const point = parseNearby(req.query);
      if (point.error) return res.status(400).json({ message: point.error });
      const near = await Showroom.aggregate([geoNearStage(point, { isActive: { $ne: false }, isDemo: false }), { $project: { distanceMeters: 1 } }]);
      distances = new Map(near.map(s => [String(s._id), s.distanceMeters / 1000]));
      filter.showroom = { $in: near.map(s => s._id) };
    }
    let vehicles = await Vehicle.find(filter).populate('showroom', CARD_SHOWROOM).sort({ createdAt: -1 }).limit(distances ? 500 : limit);
    if (distances) {
      vehicles = vehicles.map(v => ({ ...v.toObject(), distance: distances.get(String(v.showroom?._id)) }))
        .sort((a, b) => a.distance - b.distance).slice(0, limit);
    }
    res.set('Cache-Control', 'no-store');
    res.json(vehicles);
  } catch (error) { fail(res, error, 'searchVehicles'); }
};

exports.getBrands = async (req, res) => {
  try {
    const brands = await Vehicle.distinct('brand', buildVehicleFilter({ type: req.query.type, category: req.query.category }));
    res.json(brands.sort((a, b) => a.localeCompare(b)));
  } catch (error) { fail(res, error, 'getBrands'); }
};

exports.getModels = async (req, res) => {
  try {
    const filter = buildVehicleFilter({ type: req.query.type, category: req.query.category, brand: req.query.brand });
    const models = await Vehicle.distinct('model', filter);
    res.json(models.sort((a, b) => a.localeCompare(b)));
  } catch (error) { fail(res, error, 'getModels'); }
};

const syncInventory = (vehicle, userId) => ShowroomInventory.findOneAndUpdate(
  { vehicle: vehicle._id },
  { showroom: vehicle.showroom?._id || vehicle.showroom, stock: vehicle.available ? 1 : 0, status: vehicle.available ? 'available' : 'inactive', updatedBy: userId },
  { upsert: true, new: true }
);

const syncVariant = vehicle => vehicle.variant && CarVariant.findOneAndUpdate(
  { vehicle: vehicle._id, name: vehicle.variant },
  { year: vehicle.year, exShowroomPrice: vehicle.price, specifications: vehicle.specifications, isDemo: vehicle.isDemo, priceIsDemo: vehicle.priceIsDemo, source: vehicle.source, lastUpdatedAt: new Date() },
  { upsert: true, new: true }
);

// A price counts as sourced only when both a source and its date are given.
const provenance = data => {
  const ok = Boolean(data.source && data.sourceUpdatedAt);
  return { priceIsDemo: !ok, source: ok ? data.source : 'Listed by showroom' };
};

exports.createVehicle = async (req, res) => {
  try {
    if (!['dealer', 'admin'].includes(req.user.role)) return res.status(403).json({ message: 'Not authorized to add vehicles' });
    const showroomId = req.user.role === 'dealer' ? req.user.showroom : req.body.showroom;
    if (!showroomId) return res.status(400).json({ message: 'Register your showroom before adding vehicles.' });
    if (req.body.showroom && !canManage(req.user, req.body.showroom)) return res.status(403).json({ message: 'You can only add vehicles to your own showroom.' });
    const showroom = await Showroom.findById(showroomId);
    if (!showroom) return res.status(404).json({ message: 'Showroom not found' });

    const { errors, data } = cleanVehicleInput(req.body);
    if (errors.length) return res.status(400).json({ message: errors.join(' '), errors });
    const vehicle = await Vehicle.create({ ...data, ...provenance(data), showroom: showroom._id, isDemo: false });
    await syncInventory(vehicle, req.user._id);
    await syncVariant(vehicle);
    if (!showroom.vehicleTypes.includes(vehicle.type)) await Showroom.updateOne({ _id: showroom._id }, { $addToSet: { vehicleTypes: vehicle.type } });
    res.status(201).json(vehicle);
  } catch (error) { fail(res, error, 'createVehicle'); }
};

exports.updateVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (!canManage(req.user, vehicle.showroom)) return res.status(403).json({ message: 'Not authorized to update this vehicle' });
    const { errors, data } = cleanVehicleInput(req.body, vehicle.toObject());
    if (errors.length) return res.status(400).json({ message: errors.join(' '), errors });
    if (['price', 'source', 'sourceUpdatedAt'].some(k => req.body[k] !== undefined)) Object.assign(data, provenance(data));
    vehicle.set(data);
    await vehicle.save();
    await syncInventory(vehicle, req.user._id);
    await syncVariant(vehicle);
    await vehicle.populate('showroom', CARD_SHOWROOM);
    res.json(vehicle);
  } catch (error) { fail(res, error, 'updateVehicle'); }
};

exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (!canManage(req.user, vehicle.showroom)) return res.status(403).json({ message: 'Not authorized to delete this vehicle' });
    await vehicle.deleteOne();
    await Promise.all([ShowroomInventory.deleteMany({ vehicle: vehicle._id }), CarVariant.deleteMany({ vehicle: vehicle._id }), Favourite.deleteMany({ car: vehicle._id })]);
    vehicle.images.forEach(removeUpload);
    res.json({ message: 'Vehicle removed' });
  } catch (error) { fail(res, error, 'deleteVehicle'); }
};

// Checks ownership BEFORE multer writes anything to disk.
exports.requireVehicleOwner = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (!canManage(req.user, vehicle.showroom)) return res.status(403).json({ message: 'Not authorized to change images of this vehicle' });
    req.vehicle = vehicle;
    next();
  } catch (error) { fail(res, error, 'requireVehicleOwner'); }
};

exports.uploadVehicleImages = async (req, res) => {
  try {
    const paths = (req.files || []).map(f => `/uploads/vehicles/${f.filename}`);
    if (!paths.length) return res.status(400).json({ message: 'No images uploaded' });
    if (req.vehicle.images.length + paths.length > 20) { paths.forEach(removeUpload); return res.status(400).json({ message: 'A listing can have at most 20 photos.' }); }
    req.vehicle.images.push(...paths);
    await req.vehicle.save();
    res.json(req.vehicle);
  } catch (error) { fail(res, error, 'uploadVehicleImages'); }
};

// Reorder (first = main photo) or remove photos. Only URLs already on the listing are accepted.
exports.setVehicleImages = async (req, res) => {
  try {
    const current = req.vehicle.images.map(String);
    const next = Array.isArray(req.body.images) ? [...new Set(req.body.images.map(String))] : null;
    if (!next || next.some(url => !current.includes(url))) return res.status(400).json({ message: 'Invalid image list.' });
    req.vehicle.images = next;
    await req.vehicle.save();
    current.filter(url => !next.includes(url)).forEach(removeUpload);
    res.json(req.vehicle);
  } catch (error) { fail(res, error, 'setVehicleImages'); }
};
