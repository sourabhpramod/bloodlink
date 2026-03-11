const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema({
  hospital_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital', required: true,
  },
  blood_group: {
    type: String, required: true,
    enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-'],
  },
  urgency_level: {
    type: String, enum: ['Emergency','Standard'], default: 'Standard',
  },
  units_needed: { type: Number, default: 1 },
  notes:        { type: String, default: '' },

  // Status visible to hospital as a label
  status: { type: String, enum: ['Active','Fulfilled'], default: 'Active' },

  // Inherited from hospital — used for donor $near queries
  location: {
    type:        { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
  },

  // Donors who pressed "decline" — card hidden from them
  declined_by: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],

  // Which donor accepted (privacy: not exposed to hospital view)
  accepted_by: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', default: null },

}, { timestamps: true });

bloodRequestSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);