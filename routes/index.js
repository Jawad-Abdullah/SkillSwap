// Map API URLs to their controller functions.
const express = require('express');
const homeController = require('../controllers/homeController');
const authController = require('../controllers/authController');
const skillsController = require('../controllers/skillsController');
const requestsController = require('../controllers/requestsController');
const dashboardController = require('../controllers/dashboardController');
const isLoggedIn = require('../middleware/isLoggedIn');
const authRateLimit = require('../middleware/authRateLimit');

const router = express.Router();

router.get('/api/branding', homeController.getBranding);
router.get('/api/dashboard', dashboardController.getDashboard);
router.post('/api/auth/register', authRateLimit, authController.register);
router.post('/api/auth/login', authRateLimit, authController.login);
router.post('/api/auth/logout', authController.logout);
router.get('/api/profile', isLoggedIn, authController.getProfile);
router.put('/api/profile', isLoggedIn, authController.updateProfile);
router.get('/api/skills', skillsController.listSkills);
router.get('/api/skills/:id', skillsController.getSkill);
router.post('/api/skills', isLoggedIn, skillsController.createSkill);
router.put('/api/skills/:id', isLoggedIn, skillsController.updateSkill);
router.delete('/api/skills/:id', isLoggedIn, skillsController.deleteSkill);
router.get('/api/requests', isLoggedIn, requestsController.listRequests);
router.post('/api/requests', isLoggedIn, requestsController.createRequest);
router.patch('/api/requests/:id/status', isLoggedIn, requestsController.updateRequestStatus);
router.post('/api/requests/:id/reviews', isLoggedIn, requestsController.createReview);

module.exports = router;
