import 'dotenv/config';
import app from './app.js';
import prisma from './config/db.js';
import { appState } from './config/state.js';

const PORT = process.env.PORT || 3000;

const connectWithRetry = async () => {
  try {
    await prisma.$connect();
    appState.dbReady = true;
    console.log('PostgreSQL connected via Prisma (Supabase)');
  } catch (err) {
    console.error('DB connection failed, retrying in 5s…', err.message);
    setTimeout(connectWithRetry, 5000);
  }
};

// Start HTTP server immediately — do not wait for DB
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

connectWithRetry();
