const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');

// PUT /api/hospitals/profile — onboarding
exports.updateProfile = async (req, res) => {
  try {
    const { hospital_name, contact_number, longitude, latitude } = req.body;

    const updates = {
      hospital_name,
      contact_number,
      onboarding_done: true,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
    };

    const hospital = await Hospital.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ success: true, data: hospital });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/hospitals/requests — create a new blood request
exports.createRequest = async (req, res) => {
  try {
    const hospital = req.user;

    if (!hospital.onboarding_done)
      return res.status(400).json({ success: false, message: 'Complete hospital onboarding first.' });

    const { blood_group, urgency_level, units_needed, notes } = req.body;

    // Check if hospital location is set (needed for donor matching)
    if (!hospital.location?.coordinates?.length)
      return res.status(400).json({ success: false, message: 'Hospital location not set.' });

    // Attach hospital location to request for geospatial donor matching
    const request = await BloodRequest.create({
      hospital_id:   hospital._id,
      blood_group,
      urgency_level: urgency_level || 'Standard',
      units_needed:  units_needed || 1,
      notes:         notes || '',
      location:      hospital.location, // inherited so $near queries work
    });

    res.status(201).json({ success: true, data: formatCard(request, hospital) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/hospitals/requests — hospital sees their own request cards
exports.getMyRequests = async (req, res) => {
  try {
    const requests = await BloodRequest.find({ hospital_id: req.user._id })
      .sort({ createdAt: -1 });

    const cards = requests.map((r) => formatCard(r, req.user));

    res.json({ success: true, count: cards.length, data: cards });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/hospitals/requests/:id — delete a request card
exports.deleteRequest = async (req, res) => {
  try {
    const request = await BloodRequest.findOne({
      _id:         req.params.id,
      hospital_id: req.user._id, // ensures hospital can only delete their own
    });

    if (!request)
      return res.status(404).json({ success: false, message: 'Request not found.' });

    await request.deleteOne();
    res.json({ success: true, message: 'Request deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Shared card formatter — status label your frontend displays
function formatCard(r, hospital) {
  return {
    request_id:    r._id,
    blood_group:   r.blood_group,
    urgency_level: r.urgency_level,
    units_needed:  r.units_needed,
    notes:         r.notes,
    // This is the variable you display on the card badge
    status_label:  r.status === 'Fulfilled' ? 'Accepted' : 'Not Yet Accepted',
    status:        r.status,
    created_at:    r.createdAt,
  };
}