import express from 'express';
import {
  createMistake,
  getMistakes,
  deleteMistake,
  getMistakeStats,
} from './mistakeController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .post(createMistake)
  .get(getMistakes);

router.get('/stats', getMistakeStats);
router.delete('/:id', deleteMistake);

export default router;
