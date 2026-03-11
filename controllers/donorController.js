const Donor = require('../models/Donor');
const BloodRequest = require('../models/BloodRequest');

// PUT /api/donors/profile — onboarding + profile updates
exports.updateProfile = async (req, res) => {
  try {
    const { name, blood_group, age, weight, last_donation_date, longitude, latitude } = req.body;

    const updates = {
      name,
      blood_group,
      age,
      weight,
      last_donation_date: last_donation_date || null,
      onboarding_done: true,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
    };

    const donor = await Donor.findByIdAndUpdate(req.user._id, updates, { new: true });

    res.json({ success: true, data: donor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/donors/profile — profile page data + eligibility
exports.getProfile = async (req, res) => {
  try {
    const donor = await Donor.findById(req.user._id);

    res.json({
      success: true,
      data: {
        name:               donor.name,
        email:              donor.email,
        blood_group:        donor.blood_group,
        age:                donor.age,
        weight:             donor.weight,
        last_donation_date: donor.last_donation_date,
        location:           donor.location.coordinates,
        // eligibility virtual — tells frontend "Eligible" or "X days left"
        eligibility:        donor.eligibility,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/donors/requests — active request cards for donor dashboard
exports.getMatchingRequests = async (req, res) => {
  try {
    const donor = await Donor.findById(req.user._id);

    // Donor must have completed onboarding to see requests
    if (!donor.onboarding_done) {
      return res.status(400).json({ success: false, message: 'Complete onboarding first.' });
    }

    const radiusInMeters = (parseFloat(process.env.SEARCH_RADIUS_KM) || 50) * 1000;

    // Only show requests the donor hasn't declined, with matching blood group,
    // within radius, and that are still Active
    const requests = await BloodRequest.find({
      blood_group: donor.blood_group,
      status: 'Active',
      declined_by: { $ne: donor._id },   // hide declined cards
      accepted_by: null,                 // hide fulfilled requests
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: donor.location.coordinates,
          },
          $maxDistance: radiusInMeters,
        },
      },
    }).populate('hospital_id', 'hospital_name contact_number location');

    const cards = requests.map((r) => ({
      request_id:    r._id,
      blood_group:   r.blood_group,
      urgency_level: r.urgency_level,
      units_needed:  r.units_needed,
      notes:         r.notes,
      status:        r.status,
      created_at:    r.createdAt,
      hospital: {
        name:        r.hospital_id?.hospital_name,
        contact:     r.hospital_id?.contact_number,
        coordinates: r.hospital_id?.location?.coordinates,
      },
    }));

    res.json({ success: true, count: cards.length, data: cards });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/donors/requests/:id/respond — accept or decline a card
exports.respondToRequest = async (req, res) => {
  try {
    const { action } = req.body; // 'accept' | 'decline'
    const donor = await Donor.findById(req.user._id);
    const request = await BloodRequest.findById(req.params.id);

    if (!request)
      return res.status(404).json({ success: false, message: 'Request not found.' });

    if (request.status === 'Fulfilled')
      return res.status(400).json({ success: false, message: 'This request is already fulfilled.' });

    if (action === 'decline') {
      // Just push donor into declined_by — card disappears from their view
      await BloodRequest.findByIdAndUpdate(req.params.id, {
        $addToSet: { declined_by: donor._id },
      });
      return res.json({ success: true, message: 'Request declined. Card removed from your view.' });
    }

    if (action === 'accept') {
      // Check 90-day eligibility before allowing accept
      const { eligible, days_left } = donor.eligibility;
      if (!eligible) {
        return res.status(400).json({
          success: false,
          message: `You are not eligible yet. ${days_left} day(s) remaining.`,
          days_left,
        });
      }

      // Mark request as Fulfilled + record who accepted
      await BloodRequest.findByIdAndUpdate(req.params.id, {
        status: 'Fulfilled',
        accepted_by: donor._id,
      });

      // Trigger the 90-day rule — set last_donation_date to today
      await Donor.findByIdAndUpdate(donor._id, {
        last_donation_date: new Date(),
      });

      return res.json({
        success: true,
        message: 'Accepted! The hospital has been notified. 90-day donation window started.',
      });
    }

    res.status(400).json({ success: false, message: 'Action must be "accept" or "decline".' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};