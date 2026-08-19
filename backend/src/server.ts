import app from './app.js';

if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL CONFIGURATION ERROR: JWT_SECRET environment variable is missing.');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Dairy Farm Backend API Server running on port ${PORT}`);
});
