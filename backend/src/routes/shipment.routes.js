import { Router } from 'express';
import {
  streamShipments,
  createShipment,
  listShipments,
  getShipment,
  updateShipmentStatus,
} from '../controllers/shipment.controller.js';
import { requireDB } from '../middlewares/dbCheck.middleware.js';

const router = Router();

// SSE stream — no DB needed to open connection
router.get('/stream', streamShipments);

// All data routes require DB
router.get('/', requireDB, listShipments);
router.post('/', requireDB, createShipment);
router.get('/:id', requireDB, getShipment);
router.patch('/:id/status', requireDB, updateShipmentStatus);

export default router;
