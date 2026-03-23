import { randomBytes } from 'crypto';

/**
 * Generate a unique 8-character alphanumeric referral code
 */
export const generateReferralCode = () => {
  return randomBytes(4).toString('hex').toUpperCase();
};

/**
 * Format naira amount
 */
export const formatNaira = (amount) => {
  return `₦${parseFloat(amount || 0).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Mask a phone number for display
 */
export const maskPhone = (phone) => {
  if (!phone) return '';
  return phone.slice(0, 4) + '****' + phone.slice(-3);
};

/**
 * Sleep utility for async delays
 */
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Generate a unique transaction reference
 */
export const generateReference = (prefix = 'TXN') => {
  return `${prefix}-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
};
