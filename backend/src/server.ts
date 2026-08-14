import app from './app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Dairy Farm Backend API Server running on port ${PORT}`);
});
