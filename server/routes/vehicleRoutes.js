const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const { vehicleImages } = require('../middleware/upload');

// Get all vehicles
router.get('/', optionalAuth, vehicleController.getAllVehicles);

// Search vehicles (validation lives in config/categories.js and config/geo.js)
router.get('/search', optionalAuth, vehicleController.searchVehicles);

router.get('/brands', vehicleController.getBrands);
router.get('/models', vehicleController.getModels);

// Get vehicle by ID
router.get('/:id', vehicleController.getVehicleById);

// Create new vehicle (dealer only)
router.post('/', auth, vehicleController.createVehicle);

// Upload images for a vehicle
router.post('/:id/images', auth, vehicleController.requireVehicleOwner, vehicleImages, vehicleController.uploadVehicleImages);
router.put('/:id/images', auth, vehicleController.requireVehicleOwner, vehicleController.setVehicleImages);


// Update vehicle (dealer only)
router.put('/:id', auth, vehicleController.updateVehicle);

// Delete vehicle (dealer only)
router.delete('/:id', auth, vehicleController.deleteVehicle);

module.exports = router;
