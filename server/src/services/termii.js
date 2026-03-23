import axios from 'axios';
import { redis } from './redis.js';

const termii = axios.create({
  baseURL: process.env.TERMII_BASE_URL || 'https://api.ng.termii.com/api',
  timeout: 15000,
});

const OTP_TTL = 600; // 10 minutes
const OTP_LENGTH = 6;

const generateOtp = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

/**
 * Send OTP via Termii SMS
 * Stores OTP in Redis with TTL
 */
export const sendOTP = async (phone, purpose = 'verification') => {
  const otp = generateOtp();
  const key = `otp:${purpose}:${phone}`;

  await redis.setex(key, OTP_TTL, otp);

  const messages = {
    registration: `Your CardSwap verification code is ${otp}. Valid for 10 minutes. Do not share.`,
    reset_password: `Your CardSwap password reset code is ${otp}. Valid for 10 minutes. Do not share.`,
    verification: `Your CardSwap OTP is ${otp}. Valid for 10 minutes.`,
  };

  const body = {
    to: phone.startsWith('+') ? phone : `+234${phone.slice(1)}`,
    from: process.env.TERMII_SENDER_ID,
    sms: messages[purpose] || messages.verification,
    type: 'plain',
    channel: 'dnd',
    api_key: process.env.TERMII_API_KEY,
  };

  if (process.env.NODE_ENV === 'development') {
    console.log(`📱 OTP for ${phone} [${purpose}]: ${otp}`);
    return { message_id: 'dev_mode', otp };
  }

  const { data } = await termii.post('/sms/send', body);
  return data;
};

/**
 * Verify an OTP from Redis
 * Deletes OTP after successful verification
 */
export const verifyOTP = async (phone, otp, purpose = 'registration') => {
  const key = `otp:${purpose}:${phone}`;
  const stored = await redis.get(key);

  if (!stored) return false;
  if (stored !== otp.toString()) return false;

  await redis.del(key);
  return true;
};
