import { appState } from '../config/state.js';
import { ensureDbConnected } from '../config/db.js';

export const requireDB = async (req, res, next) => {
  if (!appState.dbReady) {
    try {
      await ensureDbConnected();
    } catch {
      return res.status(503).json({
        success: false,
        message: 'Database connecting… please wait a moment and retry.',
      });
    }
  }
  next();
};
