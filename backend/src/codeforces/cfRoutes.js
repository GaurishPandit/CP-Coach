import express from 'express';
import { syncData, getCFProfileData, getContests } from './cfController.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.post('/sync', syncData);
router.get('/profile-data', getCFProfileData);
router.get('/contests', getContests);

export default router;
