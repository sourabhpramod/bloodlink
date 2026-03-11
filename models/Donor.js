const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const donorSchema = new mongoose.Schema({
  name:       { type: String, default: null },
  email:      { type: String, required: true, unique: true, lowercase: true },
  password:   { type: String, required: true, select: false },

  // Onboarding fields — filled after signup
  blood_group:        { type: String, enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-'], default: null },
  age:                { type: Number, default: null },
  weight:             { type: Number, default: null },
  last_donation_date: { type: Date, default: null },
  onboarding_done:    { type: Boolean, default: false },

  location: {
    type:        { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
  },

}, { timestamps: true });

donorSchema.index({ location: '2dsphere' });

donorSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
  });

donorSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Virtual: is donor currently eligible to donate?
donorSchema.virtual('eligibility').get(function () {
  if (!this.last_donation_date) return { eligible: true, days_left: 0 };
  const daysSince = Math.floor((Date.now() - new Date(this.last_donation_date)) / (1000 * 60 * 60 * 24));
  if (daysSince >= 90) return { eligible: true, days_left: 0 };
  return { eligible: false, days_left: 90 - daysSince };
});

donorSchema.set('toJSON', { virtuals: true });
donorSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Donor', donorSchema);