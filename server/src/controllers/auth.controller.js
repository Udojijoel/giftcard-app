import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../services/prisma.js';
import { redis } from '../services/redis.js';
import { sendOTP, verifyOTP } from '../services/termii.js';
import { sendWelcomeEmail } from '../services/email.js';
import { createWallet } from '../services/wallet.js';
import { AppError } from '../utils/AppError.js';
import { generateReferralCode } from '../utils/helpers.js';

/** Generate JWT access + refresh token pair */
const generateTokens = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
  const refreshToken = jwt.sign(
    { userId, role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
  return { accessToken, refreshToken };
};

/** Set refresh token as httpOnly cookie */
const setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
};

/**
 * POST /api/auth/register
 * Step 1: Register phone, password, PIN → send OTP
 */
export const register = async (req, res, next) => {
  try {
    const { phone, password, pin, full_name, referral_code } = req.body;

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) throw new AppError('Phone number already registered', 400);

    const password_hash = await bcrypt.hash(password, 12);
    const pin_hash = await bcrypt.hash(pin, 10);

    let referred_by = null;
    if (referral_code) {
      const referrer = await prisma.user.findUnique({ where: { referral_code } });
      if (referrer) referred_by = referrer.id;
    }

    const tempUser = {
      phone, password_hash, pin_hash,
      full_name: full_name || null,
      referred_by,
      referral_code: generateReferralCode(),
    };

    await redis.setex(`reg:${phone}`, 600, JSON.stringify(tempUser));
    await sendOTP(phone, 'registration');

    res.status(200).json({
      success: true,
      message: 'OTP sent to your phone number',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/verify-otp
 * Step 2: Verify OTP → create account
 */
export const verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp, purpose } = req.body;

    const valid = await verifyOTP(phone, otp);
    if (!valid) throw new AppError('Invalid or expired OTP', 400);

    if (purpose === 'registration') {
      const tempData = await redis.get(`reg:${phone}`);
      if (!tempData) throw new AppError('Registration session expired. Please restart.', 400);

      const userData = JSON.parse(tempData);

      const user = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({ data: userData });
        await createWallet(tx, newUser.id);

        if (newUser.referred_by) {
          await tx.referral.create({
            data: {
              referrer_id: newUser.referred_by,
              referred_id: newUser.id,
              bonus_amount: 1000,
            },
          });
        }
        return newUser;
      });

      await redis.del(`reg:${phone}`);

      if (user.email) {
        await sendWelcomeEmail(user.email, user.full_name || 'User');
      }

      const { accessToken, refreshToken } = generateTokens(user.id, user.role);
      setRefreshCookie(res, refreshToken);

      return res.status(201).json({
        success: true,
        message: 'Account created successfully',
        data: {
          user: { id: user.id, phone: user.phone, full_name: user.full_name, role: user.role, kyc_status: user.kyc_status },
          accessToken,
        },
      });
    }

    if (purpose === 'reset_password') {
      await redis.setex(`otp_verified:${phone}`, 300, '1');
      return res.json({ success: true, message: 'OTP verified. You may now reset your password.' });
    }

    res.json({ success: true, message: 'OTP verified' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { identifier, password, pin } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: identifier }],
        is_active: true,
      },
    });

    if (!user) throw new AppError('Invalid credentials', 401);
    if (user.is_frozen) throw new AppError('Your account has been suspended. Contact support.', 403);

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) throw new AppError('Invalid credentials', 401);

    const pinValid = await bcrypt.compare(pin, user.pin_hash);
    if (!pinValid) throw new AppError('Invalid PIN', 401);

    await prisma.user.update({
      where: { id: user.id },
      data: { last_login_at: new Date() },
    });

    const { accessToken, refreshToken } = generateTokens(user.id, user.role);
    setRefreshCookie(res, refreshToken);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id, phone: user.phone, email: user.email,
          full_name: user.full_name, profile_photo: user.profile_photo,
          role: user.role, kyc_status: user.kyc_status,
          referral_code: user.referral_code,
        },
        accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/refresh-token
 */
export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) throw new AppError('No refresh token', 401);

    const blacklisted = await redis.get(`blacklist:${token}`);
    if (blacklisted) throw new AppError('Token revoked', 401);

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError('Invalid refresh token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId, is_active: true },
    });
    if (!user || user.is_frozen) throw new AppError('Account not found or suspended', 401);

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user.id, user.role);
    await redis.setex(`blacklist:${token}`, 30 * 24 * 60 * 60, '1');
    setRefreshCookie(res, newRefreshToken);

    res.json({ success: true, data: { accessToken } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      return res.json({ success: true, message: 'If that number exists, an OTP has been sent.' });
    }
    await sendOTP(phone, 'reset_password');
    res.json({ success: true, message: 'OTP sent to your phone number' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { phone, new_password } = req.body;

    const verified = await redis.get(`otp_verified:${phone}`);
    if (!verified) throw new AppError('OTP not verified or session expired', 400);

    const password_hash = await bcrypt.hash(new_password, 12);
    await prisma.user.update({ where: { phone }, data: { password_hash } });
    await redis.del(`otp_verified:${phone}`);

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await redis.setex(`blacklist:${token}`, 30 * 24 * 60 * 60, '1');
    }
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/auth/change-pin
 */
export const changePin = async (req, res, next) => {
  try {
    const { current_pin, new_pin } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const valid = await bcrypt.compare(current_pin, user.pin_hash);
    if (!valid) throw new AppError('Current PIN is incorrect', 400);

    const pin_hash = await bcrypt.hash(new_pin, 10);
    await prisma.user.update({ where: { id: req.user.id }, data: { pin_hash } });

    res.json({ success: true, message: 'PIN changed successfully' });
  } catch (err) {
    next(err);
  }
};
