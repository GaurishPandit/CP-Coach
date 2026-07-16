import express from 'express';
import { getAnalyticsSummary } from './analyticsController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/summary', getAnalyticsSummary);

export default router;
