require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const connectDB = require('./config/db');

const app = express();

connectDB();

app.use(cors());
app.use(express.json());

// ── Serve frontend static files ───────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ────────────────────────────────────────────────
app.use('/api/auth',      require('./routes/authRoutes'));
app.use('/api/donors',    require('./routes/donorRoutes'));
app.use('/api/hospitals', require('./routes/hospitalRoutes'));

// ── Health check ──────────────────────────────────────────────
app.get('/api', (_, res) => res.json({ message: '🩸 Blood Link API running.' }));

// ── Fallback: serve index.html for any non-API route ──────────
app.use((req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    } else {
      res.status(404).json({ success: false, message: 'Route not found.' });
    }
  });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));