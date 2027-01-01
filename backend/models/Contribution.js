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
    // a proposed change to approved content; payload stays live until an admin accepts it
    revision: {
      type: mongoose.Schema.Types.Mixed, default: null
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