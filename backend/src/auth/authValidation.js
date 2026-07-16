// Authentication payload validation middleware

export const validateRegister = (req, res, next) => {
  const { email, password, cfHandle } = req.body;

  if (!email || !email.includes('@')) {
    res.status(400);
    return next(new Error('Please provide a valid email address'));
  }

  if (!password || password.length < 6) {
    res.status(400);
    return next(new Error('Password must be at least 6 characters long'));
  }

  if (cfHandle && cfHandle.trim().length === 0) {
    res.status(400);
    return next(new Error('Codeforces handle cannot be empty if provided'));
  }

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !email.includes('@')) {
    res.status(400);
    return next(new Error('Please provide a valid email address'));
  }

  if (!password) {
    res.status(400);
    return next(new Error('Password is required'));
  }

  next();
};
