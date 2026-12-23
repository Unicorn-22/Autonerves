const express = require('express');
const router = express.Router();
const showroomController = require('../controllers/showroomController');
const auth = require('../middleware/auth');
const { showroomImages } = require('../middleware/upload');

router.get('/', showroomController.getAllShowrooms);
router.get('/nearby', showroomController.getNearbyShowrooms);
router.get('/mine', auth, showroomController.getMine);
router.get('/:id', showroomController.getShowroomById);
router.get('/:id/vehicles', showroomController.getShowroomVehicles);

router.post('/', auth, showroomController.createShowroom);
router.put('/:id', auth, showroomController.updateShowroom);
router.delete('/:id', auth, showroomController.deleteShowroom);
router.post('/:id/images', auth, showroomController.requireShowroomOwner, showroomImages, showroomController.uploadShowroomImages);
router.delete('/:id/photos', auth, showroomController.requireShowroomOwner, showroomController.deleteShowroomPhoto);

module.exports = router;
