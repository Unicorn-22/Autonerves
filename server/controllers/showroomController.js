const Showroom = require('../models/Showroom');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const { parseNearby, geoNearStage } = require('../config/geo');
const { removeUpload } = require('../middleware/upload');

const escapeRegex = value => String(value).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Get all showrooms with pagination
exports.getAllShowrooms = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    
    const filter = { isActive: { $ne: false } };
    if (req.query.city) filter.$or = ['city','state','name'].map(field => ({ [field]: new RegExp(escapeRegex(req.query.city), 'i') }));
    const showrooms = await Showroom.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Showroom.countDocuments(filter);
    
    res.json({
      showrooms,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Error in getAllShowrooms:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get showroom by ID
exports.getShowroomById = async (req, res) => {
  try {
    const showroom = await Showroom.findById(req.params.id);
    
    if (!showroom) {
      return res.status(404).json({ message: 'Showroom not found' });
    }
    
    // Get vehicle count
    const vehicleCount = await Vehicle.countDocuments({ showroom: showroom._id });
    
    // Get popular brands in this showroom
    const brandsAggregate = await Vehicle.aggregate([
      { $match: { showroom: showroom._id } },
      { $group: { _id: '$brand', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    
    const popularBrands = brandsAggregate.map(item => item._id);
    
    // Combine showroom data with additional information
    const showroomData = {
      ...showroom.toObject(),
      vehicleCount,
      popularBrands
    };
    
    res.json(showroomData);
  } catch (error) {
    console.error('Error in getShowroomById:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all vehicles for a showroom
exports.getShowroomVehicles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const vehicles = await Vehicle.find({ showroom: req.params.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Vehicle.countDocuments({ showroom: req.params.id });

    res.json({
      vehicles,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Error in getShowroomVehicles:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// Nearby showrooms from real stored coordinates, nearest first, each with its distance in km.
// Seeded demo records are excluded: their coordinates are not real locations.
exports.getNearbyShowrooms = async (req, res) => {
  try {
    const point = parseNearby(req.query);
    if (point.error) return res.status(400).json({ message: point.error });
    const { vehicleType, brand } = req.query;
    const query = { isActive: { $ne: false }, isDemo: false };
    if (vehicleType && vehicleType !== 'all') query.vehicleTypes = String(vehicleType);
    if (brand) query._id = { $in: await Vehicle.find({ brand: new RegExp(escapeRegex(brand), 'i') }).distinct('showroom') };
    const rows = await Showroom.aggregate([geoNearStage(point, query), { $limit: 500 }]);
    const counts = await Vehicle.aggregate([
      { $match: { showroom: { $in: rows.map(r => r._id) }, available: { $ne: false } } },
      { $group: { _id: '$showroom', count: { $sum: 1 } } },
    ]);
    const byId = new Map(counts.map(c => [String(c._id), c.count]));
    res.set('Cache-Control', 'no-store');
    res.json(rows.map(({ distanceMeters, owner, ...s }) => ({ ...s, distanceKm: distanceMeters / 1000, vehicleCount: byId.get(String(s._id)) || 0 })));
  } catch (error) {
    console.error('Error in getNearbyShowrooms:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const EDITABLE = ['name', 'address', 'city', 'state', 'postalCode', 'phone', 'email', 'hours', 'vehicleTypes', 'description', 'services', 'specialties'];
const pick = body => Object.fromEntries(EDITABLE.filter(k => body[k] !== undefined).map(k => [k, body[k]]));
const owns = (user, id) => user.role === 'admin' || (user.role === 'dealer' && user.showroom && String(user.showroom) === String(id));

// Accepts { location: { coordinates: [lng, lat] } } or { lat, lng }.
const readLocation = body => {
  let c = body.location?.coordinates;
  if (!c && body.lat !== undefined && body.lng !== undefined && body.lat !== '' && body.lng !== '') c = [body.lng, body.lat];
  if (!c) return null;
  const [lng, lat] = c.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return { error: true };
  return { type: 'Point', coordinates: [lng, lat] };
};

const sendError = (res, error, where) => {
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
  if (error.name === 'CastError') return res.status(404).json({ message: 'Showroom not found' });
  console.error(`Error in ${where}:`, error.message);
  return res.status(500).json({ message: 'Server error' });
};

exports.getMine = async (req, res) => {
  try {
    if (req.user.role === 'admin') return res.json(await Showroom.find().sort({ createdAt: -1 }));
    if (req.user.role !== 'dealer') return res.status(403).json({ message: 'Dealer access required.' });
    res.json(req.user.showroom ? await Showroom.find({ _id: req.user.showroom }) : []);
  } catch (error) { sendError(res, error, 'getMine'); }
};

// A dealer registers one showroom; an admin may create any number.
exports.createShowroom = async (req, res) => {
  try {
    if (!['dealer', 'admin'].includes(req.user.role)) return res.status(403).json({ message: 'Only dealers can register a showroom.' });
    if (req.user.role === 'dealer' && req.user.showroom && await Showroom.exists({ _id: req.user.showroom })) {
      return res.status(400).json({ message: 'Your account already has a showroom.' });
    }
    const location = readLocation(req.body);
    if (location?.error) return res.status(400).json({ message: 'Invalid map location.' });
    if (!location && req.user.role === 'dealer') return res.status(400).json({ message: 'Select your showroom location on the map.' });
    const data = pick(req.body);
    if (!data.vehicleTypes?.length) return res.status(400).json({ message: 'Choose at least one vehicle type.' });
    const showroom = await Showroom.create({
      ...data, ...(location ? { location } : {}),
      showroomCode: `AN-${Date.now().toString(36).toUpperCase()}`,
      isDemo: false, owner: req.user._id,
    });
    if (req.user.role === 'dealer') await User.updateOne({ _id: req.user._id }, { showroom: showroom._id });
    res.status(201).json(showroom);
  } catch (error) { sendError(res, error, 'createShowroom'); }
};

exports.updateShowroom = async (req, res) => {
  try {
    if (!owns(req.user, req.params.id)) return res.status(403).json({ message: 'Not authorized to update this showroom' });
    const showroom = await Showroom.findById(req.params.id);
    if (!showroom) return res.status(404).json({ message: 'Showroom not found' });
    const location = readLocation(req.body);
    if (location?.error) return res.status(400).json({ message: 'Invalid map location.' });
    showroom.set(pick(req.body));
    // Confirming a real location turns a seeded demo record into a real one.
    if (location) { showroom.set('location', location); showroom.isDemo = false; }
    if (req.user.role === 'admin' && typeof req.body.isActive === 'boolean') showroom.isActive = req.body.isActive;
    await showroom.save();
    res.json(showroom);
  } catch (error) { sendError(res, error, 'updateShowroom'); }
};

exports.requireShowroomOwner = async (req, res, next) => {
  try {
    if (!owns(req.user, req.params.id)) return res.status(403).json({ message: 'Not authorized to change this showroom' });
    req.showroom = await Showroom.findById(req.params.id);
    if (!req.showroom) return res.status(404).json({ message: 'Showroom not found' });
    next();
  } catch (error) { sendError(res, error, 'requireShowroomOwner'); }
};

exports.uploadShowroomImages = async (req, res) => {
  try {
    const url = f => `/uploads/showrooms/${f.filename}`;
    const logo = req.files?.logo?.[0];
    const photos = (req.files?.photos || []).map(url);
    if (!logo && !photos.length) return res.status(400).json({ message: 'No images uploaded' });
    const oldLogo = logo ? req.showroom.logo : null;
    if (logo) req.showroom.logo = url(logo);
    req.showroom.photos.push(...photos);
    await req.showroom.save();
    removeUpload(oldLogo);
    res.json(req.showroom);
  } catch (error) { sendError(res, error, 'uploadShowroomImages'); }
};

exports.deleteShowroomPhoto = async (req, res) => {
  try {
    const url = String(req.body.url || '');
    if (!req.showroom.photos.includes(url)) return res.status(404).json({ message: 'Photo not found' });
    req.showroom.photos.pull(url);
    await req.showroom.save();
    removeUpload(url);
    res.json(req.showroom);
  } catch (error) { sendError(res, error, 'deleteShowroomPhoto'); }
};

exports.deleteShowroom = async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized to delete this showroom' });
    const showroom = await Showroom.findById(req.params.id);
    if (!showroom) return res.status(404).json({ message: 'Showroom not found' });
    const vehicles = await Vehicle.find({ showroom: showroom._id }).select('images');
    await Vehicle.deleteMany({ showroom: showroom._id });
    await showroom.deleteOne();
    await User.updateMany({ showroom: showroom._id }, { showroom: null });
    vehicles.flatMap(v => v.images).concat(showroom.photos, showroom.logo).forEach(removeUpload);
    res.json({ message: 'Showroom and all associated vehicles removed' });
  } catch (error) { sendError(res, error, 'deleteShowroom'); }
};
