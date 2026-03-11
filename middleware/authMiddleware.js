const jwt = require('jsonwebtoken');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');

// Usage: protect('donor') or protect('hospital')
const protect = (role) => async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (role === 'donor') {
      req.user = await Donor.findById(decoded.id);
    } else if (role === 'hospital') {
      req.user = await Hospital.findById(decoded.id);
    }

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Account not found.' });
    }

    next();
  } catch {
    res.status(401).json({ success: false, message: 'Token invalid or expired.' });
  }
};

module.exports = { protect };