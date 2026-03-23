import axios from 'axios';

const paystack = axios.create({
  baseURL: 'https://api.paystack.co',
  headers: {
    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/**
 * Verify a Nigerian bank account via Paystack
 */
export const paystackVerifyAccount = async (account_number, bank_code) => {
  const { data } = await paystack.get('/bank/resolve', {
    params: { account_number, bank_code },
  });
  return data;
};

/**
 * Create a Paystack transfer recipient
 */
export const paystackCreateTransferRecipient = async ({ name, account_number, bank_code }) => {
  const { data } = await paystack.post('/transferrecipient', {
    type: 'nuban',
    name,
    account_number,
    bank_code,
    currency: 'NGN',
  });
  return data;
};

/**
 * Initiate a Paystack transfer
 */
export const paystackTransfer = async ({ amount, recipient, reason, reference }) => {
  const { data } = await paystack.post('/transfer', {
    source: 'balance',
    amount,
    recipient,
    reason,
    reference,
  });
  return data;
};

/**
 * Get list of Nigerian banks from Paystack
 */
export const paystackGetBanks = async () => {
  const { data } = await paystack.get('/bank?country=nigeria&perPage=100');
  return data;
};

/**
 * Verify Paystack webhook signature
 */
export const verifyWebhookSignature = (body, signature) => {
  const crypto = await import('crypto');
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
    .update(body)
    .digest('hex');
  return hash === signature;
};
