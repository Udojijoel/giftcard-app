import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  message: { success: false, message: 'Too many OTP requests. Wait 1 minute.' },
});

const registerSchema = z.object({
  phone: z.string().regex(/^(\+234|0)[789]\d{9}$/, 'Invalid Nigerian phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  pin: z.string().length(6, 'PIN must be exactly 6 digits').regex(/^\d+$/, 'PIN must be numbers only'),
  full_name: z.string().min(2).max(100).optional(),
  referral_code: z.string().optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(1, 'Phone or email required'),
  password: z.string().min(1, 'Password required'),
  pin: z.string().length(6).regex(/^\d+$/),
});

const otpSchema = z.object({
  phone: z.string().regex(/^(\+234|0)[789]\d{9}$/),
  otp: z.string().length(6).regex(/^\d+$/),
  purpose: z.enum(['registration', 'reset_password']),
});

router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/verify-otp', otpLimiter, validate(otpSchema), authController.verifyOtp);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', otpLimiter, validate(z.object({ phone: z.string() })), authController.forgotPassword);
router.post('/reset-password', validate(z.object({ phone: z.string(), new_password: z.string().min(8) })), authController.resetPassword);
router.post('/logout', authController.logout);

router.get('/me', authenticate, async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

router.patch('/change-pin', authenticate, validate(z.object({
  current_pin: z.string().length(6).regex(/^\d+$/),
  new_pin: z.string().length(6).regex(/^\d+$/),
})), authController.changePin);

export default router;
