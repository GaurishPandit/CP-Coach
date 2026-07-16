import express from 'express';
import {
  getTodaysQueue,
  getAllCards,
  addCard,
  submitReview,
  deleteCard,
  autoImport,
  getPracticeQueue,
} from './revisionController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/today', getTodaysQueue);
router.get('/practice-queue', getPracticeQueue);
router.get('/', getAllCards);
router.post('/', addCard);
router.post('/import', autoImport);
router.post('/:id/review', submitReview);
router.delete('/:id', deleteCard);

export default router;
