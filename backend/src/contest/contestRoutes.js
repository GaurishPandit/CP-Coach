import express from 'express';
import { listContests, analyseContest } from './contestController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/list', listContests);
router.get('/:contestId/analysis', analyseContest);

export default router;
