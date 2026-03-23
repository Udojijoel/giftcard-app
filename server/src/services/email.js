import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const FROM = {
  email: process.env.FROM_EMAIL,
  name: process.env.FROM_NAME || 'CardSwap',
};

/**
 * Send welcome email to new user
 */
export const sendWelcomeEmail = async (to, name) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📧 Welcome email → ${to}`);
    return;
  }
  return sgMail.send({
    to,
    from: FROM,
    subject: `Welcome to CardSwap, ${name}! 🎉`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;background:#111;color:#fff;border-radius:16px;overflow:hidden">
        <div style="background:#00C896;padding:32px;text-align:center">
          <h1 style="margin:0;color:#000;font-size:28px">CardSwap</h1>
        </div>
        <div style="padding:32px">
          <h2>Welcome, ${name}! 👋</h2>
          <p style="color:#aaa;line-height:1.6">Your account is ready. Start trading your gift cards for instant Naira payouts.</p>
          <a href="${process.env.FRONTEND_URL}/kyc" style="display:inline-block;background:#00C896;color:#000;font-weight:bold;padding:14px 28px;border-radius:12px;text-decoration:none;margin-top:16px">
            Complete KYC to Start Trading →
          </a>
          <p style="color:#666;font-size:12px;margin-top:24px">CardSwap — Fast, Secure, Trusted</p>
        </div>
      </div>
    `,
  });
};

/**
 * Send trade status email
 */
export const sendTradeStatusEmail = async (to, { name, status, amount, tradeId }) => {
  if (process.env.NODE_ENV === 'development') return;

  const subject = status === 'APPROVED'
    ? `Trade Approved — ₦${amount?.toLocaleString()} Credited`
    : `Trade Update — ${status}`;

  return sgMail.send({
    to,
    from: FROM,
    subject,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <p>Hi ${name},</p>
        <p>Your trade <strong>#${tradeId?.slice(0, 8).toUpperCase()}</strong> status: <strong>${status}</strong></p>
        ${status === 'APPROVED' ? `<p>₦${amount?.toLocaleString()} has been credited to your wallet.</p>` : ''}
        <a href="${process.env.FRONTEND_URL}/trades/${tradeId}">View Trade Details</a>
      </div>
    `,
  });
};
