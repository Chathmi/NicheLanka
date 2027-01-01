// Creates the first administrator (or promotes an existing account).
//   node scripts/createAdmin.js "Full Name" admin@example.com "StrongPassword1"
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

(async () => {
  const [name, emailRaw, password] = process.argv.slice(2);
  if (!name || !emailRaw || !password) {
    console.error('Usage: node scripts/createAdmin.js "Full Name" email password');
    process.exit(1);
  }
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email');
  if (password.length < 8 || Buffer.byteLength(password) > 72) throw new Error('Password must be 8-72 characters');

  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.status = 'active';
    await existing.save();
    console.log(`Existing user ${email} is now an active admin (password unchanged).`);
  } else {
    await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 10), role: 'admin' });
    console.log(`Admin ${email} created.`);
  }
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
