import { Router } from 'express';
import {
  getInventoryPredictions,
  createRestockOrder,
} from '../controllers/inventory.controller.js';
import { requireDB } from '../middlewares/dbCheck.middleware.js';

const router = Router();

router.get('/predictions', requireDB, getInventoryPredictions);
router.post('/restock', requireDB, createRestockOrder);

export default router;
