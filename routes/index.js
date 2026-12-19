// Map API URLs to their controller functions.
const express = require('express');
const homeController = require('../controllers/homeController');

const router = express.Router();

router.get('/api/branding', homeController.getBranding);

module.exports = router;
