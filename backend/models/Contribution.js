const mongoose = require('mongoose');

const contributionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      required: true,
      enum: ['attraction', 'service'],
    },
    status: {
      type: String,
      required: true,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected'],
    },
    payload: {
      type: mongoose.Schema.Types.Mixed, default: {}
    },
    moderatorNote: {
      type: String,
      default: ''
    },
  },
  { timestamps: true }
);

const Contribution = mongoose.model('Contribution', contributionSchema);

module.exports = Contribution;