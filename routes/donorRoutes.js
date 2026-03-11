const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const donor = require('../controllers/donorController');

router.put('/profile',                   protect('donor'), donor.updateProfile);
router.get('/profile',                   protect('donor'), donor.getProfile);
router.get('/requests',                  protect('donor'), donor.getMatchingRequests);
router.patch('/requests/:id/respond',    protect('donor'), donor.respondToRequest);

module.exports = router;