import { Router } from 'express';
import healthRoutes from './health.routes.js';
import shipmentRoutes from './shipment.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/shipments', shipmentRoutes);

export default router;
