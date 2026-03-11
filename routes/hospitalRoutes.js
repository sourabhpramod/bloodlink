const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const hospital = require('../controllers/hospitalController');

router.put('/profile',       protect('hospital'), hospital.updateProfile);
router.post('/requests',     protect('hospital'), hospital.createRequest);
router.get('/requests',      protect('hospital'), hospital.getMyRequests);
router.delete('/requests/:id', protect('hospital'), hospital.deleteRequest);

module.exports = router;