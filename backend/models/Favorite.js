const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attraction: { type: mongoose.Schema.Types.ObjectId, ref: 'Attraction', required: true },
  },
  { timestamps: true }
);

// Database-level guarantee: the same attraction can't be saved twice by the same user
favoriteSchema.index({ user: 1, attraction: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema);
