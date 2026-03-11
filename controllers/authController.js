const jwt = require('jsonwebtoken');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// ─── DONOR ────────────────────────────────────────────────

exports.registerDonor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required.' });

    if (await Donor.findOne({ email }))
      return res.status(400).json({ success: false, message: 'Email already registered.' });

    const donor = await Donor.create({ email, password });
    const token = signToken(donor._id);

    res.status(201).json({
      success: true,
      token,
      onboarding_done: false,
      user: { id: donor._id, email: donor.email, role: 'donor' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.loginDonor = async (req, res) => {
  try {
    const { email, password } = req.body;
    const donor = await Donor.findOne({ email }).select('+password');

    if (!donor || !(await donor.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = signToken(donor._id);

    res.json({
      success: true,
      token,
      onboarding_done: donor.onboarding_done,
      // Frontend uses onboarding_done to decide: go to /onboarding or /dashboard
      user: { id: donor._id, email: donor.email, role: 'donor' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── HOSPITAL ─────────────────────────────────────────────

exports.registerHospital = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required.' });

    if (await Hospital.findOne({ email }))
      return res.status(400).json({ success: false, message: 'Email already registered.' });

    const hospital = await Hospital.create({ email, password });
    const token = signToken(hospital._id);

    res.status(201).json({
      success: true,
      token,
      onboarding_done: false,
      user: { id: hospital._id, email: hospital.email, role: 'hospital' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.loginHospital = async (req, res) => {
  try {
    const { email, password } = req.body;
    const hospital = await Hospital.findOne({ email }).select('+password');

    if (!hospital || !(await hospital.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = signToken(hospital._id);

    res.json({
      success: true,
      token,
      onboarding_done: hospital.onboarding_done,
      user: { id: hospital._id, email: hospital.email, role: 'hospital' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};