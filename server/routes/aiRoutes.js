const express = require("express");
const router = express.Router();

const aiController = require("../controllers/aiController");

router.post("/vehicle-assistant", aiController.vehicleAssistant);

module.exports = router;
