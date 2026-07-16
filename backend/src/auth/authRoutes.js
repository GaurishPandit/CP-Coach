import express from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
} from './authController.js';
import { validateRegister, validateLogin } from './authValidation.js';
import { protect } from '../shared/authMiddleware.js';

const router = express.Router();

// Register and Login routes
router.post('/register', validateRegister, registerUser);
router.post('/login', validateLogin, loginUser);

// Protected Profile routes
router.route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

export default router;
