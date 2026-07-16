import express from 'express';
import {
  getHints,
  getEditorialSimplification,
  getWeaknessRoadmap,
} from './aiController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/hints', getHints);
router.post('/editorial', getEditorialSimplification);
router.get('/roadmap', getWeaknessRoadmap);

export default router;
