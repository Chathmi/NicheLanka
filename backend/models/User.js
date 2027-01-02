const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['tourist', 'contributor', 'admin'], default: 'tourist' },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: {type: Date , default: null},
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);





module.exports = User;