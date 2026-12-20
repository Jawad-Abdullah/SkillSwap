// Map API URLs to their controller functions.
const express = require('express');
const homeController = require('../controllers/homeController');
const authController = require('../controllers/authController');
const isLoggedIn = require('../middleware/isLoggedIn');

const router = express.Router();

router.get('/api/branding', homeController.getBranding);
router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.post('/api/auth/logout', authController.logout);
router.get('/api/profile', isLoggedIn, authController.getProfile);
router.put('/api/profile', isLoggedIn, authController.updateProfile);

module.exports = router;
