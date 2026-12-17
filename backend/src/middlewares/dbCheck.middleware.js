import { appState } from '../config/state.js';

export const requireDB = (req, res, next) => {
  if (!appState.dbReady) {
    return res.status(503).json({
      success: false,
      message: 'Database connecting… please wait a moment and retry.',
    });
  }
  next();
};
