import jwt from 'jsonwebtoken';
import User from './authModel.js';

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'cpcoachsecretkey123', {
    expiresIn: '30d',
  });
};

// Verify if a Codeforces handle exists
const verifyCFHandle = async (handle) => {
  if (!handle) return true;
  try {
    const response = await fetch(`https://codeforces.com/api/user.info?handles=${handle}`);
    if (response.status === 400) {
      const data = await response.json();
      if (data.status === 'FAILED' && data.comment && data.comment.includes('not found')) {
        return false;
      }
    }
    return response.ok;
  } catch (error) {
    console.error(`[Auth] Codeforces handle verification failed to connect: ${error.message}`);
    // If CF API is down or has connection issues, allow it to pass to avoid breaking the UX
    return true;
  }
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const registerUser = async (req, res, next) => {
  try {
    const { email, password, cfHandle } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please enter all fields');
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists with this email');
    }

    // Verify CF handle if provided
    if (cfHandle) {
      const isValidHandle = await verifyCFHandle(cfHandle);
      if (!isValidHandle) {
        res.status(400);
        throw new Error(`Codeforces handle "${cfHandle}" does not exist`);
      }
    }

    // Create user
    const user = await User.create({
      email,
      password,
      cfHandle: cfHandle || null,
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          email: user.email,
          cfHandle: user.cfHandle,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate a user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please enter email and password');
    }

    // Check for user
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        data: {
          _id: user._id,
          email: user.email,
          cfHandle: user.cfHandle,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user profile
 * @route   GET /api/auth/profile
 * @access  Private
 */
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      res.json({
        success: true,
        data: {
          _id: user._id,
          email: user.email,
          cfHandle: user.cfHandle,
        },
      });
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile (e.g. update CF handle)
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.email = req.body.email || user.email;
      
      if (req.body.password) {
        user.password = req.body.password;
      }

      if (req.body.cfHandle !== undefined) {
        const newHandle = req.body.cfHandle;
        
        // Only check and update if changed
        if (newHandle !== user.cfHandle) {
          if (newHandle) {
            const isValidHandle = await verifyCFHandle(newHandle);
            if (!isValidHandle) {
              res.status(400);
              throw new Error(`Codeforces handle "${newHandle}" does not exist`);
            }
          }
          user.cfHandle = newHandle || null;
        }
      }

      const updatedUser = await user.save();

      res.json({
        success: true,
        data: {
          _id: updatedUser._id,
          email: updatedUser.email,
          cfHandle: updatedUser.cfHandle,
          token: generateToken(updatedUser._id),
        },
      });
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};
