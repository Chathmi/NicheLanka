
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the NicheLanka API!' });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

const authRouter = require('./routes/auth');
app.use('/api/auth', authRouter);

app.use('/api/attractions', require('./routes/attractionRoutes'));

app.use('/api/uploads', require('./routes/uploads'));

app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/favorites', require('./routes/favoriteRoutes'));
app.use('/api/inquiries', require('./routes/inquiries'));

app.use(
  '/uploads',
  express.static(require('./utils/uploadPaths').UPLOAD_DIR, {
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
);

const contributionsRouter = require('./routes/contributions');
app.use('/api/contributions', contributionsRouter);

const adminRouter = require('./routes/admin');
app.use('/api/admin', adminRouter);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found.' },
  });
});

function errorHandler(err, req, res, next) {
  let statusCode = 500;
  if (err.status ) {
    statusCode = err.status;
  }
  let code = 'BAD_REQUEST';
  let message = 'Invalid request.';
  if (statusCode >= 500) {
    code = 'INTERNAL_ERROR';
    message = 'Internal server error.'; 
  }

  res.status(statusCode);
  res.json({
    success: false,
    error: {
      code: code,
      message: message,
    },
  });
}

app.use(errorHandler);

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');

    app.listen(PORT, () => {
      console.log(`NicheLanka API running on port ${PORT}`);
    });
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}
startServer();
