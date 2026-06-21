/**
 * Home Routes - AI Powered
 */
const express = require('express');
const router = express.Router();
const homeController = require('../controllers/homeController');
const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, homeController.getHomeData);
router.get('/feed', optionalAuth, homeController.getPersonalizedFeed);

// BUG FIX: Frontend homeAPI called /home/banners, /home/featured, /home/deals
// but only GET /home (all combined) existed. Added granular endpoints that
// extract the relevant slice from the full home data response.
router.get('/banners', optionalAuth, homeController.getBanners);
router.get('/featured', optionalAuth, homeController.getFeaturedProducts);
router.get('/deals', optionalAuth, homeController.getDeals);

module.exports = router;