const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true, trim: true, maxlength: 80 }, // snapshot, so no User lookup is needed to display it
    attraction: { type: mongoose.Schema.Types.ObjectId, ref: 'Attraction', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One review per user per attraction (edit instead of posting again)
reviewSchema.index({ user: 1, attraction: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
