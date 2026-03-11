const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');

router.post('/donor/register',   auth.registerDonor);
router.post('/donor/login',      auth.loginDonor);
router.post('/hospital/register', auth.registerHospital);
router.post('/hospital/login',    auth.loginHospital);

module.exports = router;