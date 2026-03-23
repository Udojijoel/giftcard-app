import { Router } from 'express';
import crypto from 'crypto';
import { prisma } from '../services/prisma.js';

const router = Router();

router.post('/paystack', async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
    .update(req.body)
    .digest('hex');

  if (hash !== signature) {
    return res.status(401).json({ message: 'Invalid signature' });
  }

  res.sendStatus(200);

  try {
    const event = JSON.parse(req.body.toString());

    if (event.event === 'transfer.success') {
      const { reference } = event.data;
      await prisma.payout.updateMany({
        where: { paystack_reference: reference },
        data: { status: 'COMPLETED' },
      });

      const payout = await prisma.payout.findFirst({
        where: { paystack_reference: reference },
      });

      if (payout) {
        await prisma.notification.create({
          data: {
            user_id: payout.user_id,
            title: 'Payout Successful 💰',
            body: `₦${parseFloat(payout.amount).toLocaleString()} has been sent to your bank account.`,
            type: 'PAYOUT_SUCCESS',
            data: { payout_id: payout.id },
          },
        });
      }
    }

    if (event.event === 'transfer.failed' || event.event === 'transfer.reversed') {
      const { reference, reason } = event.data;

      const payout = await prisma.payout.findFirst({
        where: { paystack_reference: reference },
      });

      if (payout) {
        await prisma.$transaction(async (tx) => {
          await tx.payout.updateMany({
            where: { paystack_reference: reference },
            data: { status: 'FAILED', failure_reason: reason || 'Transfer failed' },
          });

          const wallet = await tx.walletAccount.findUnique({
            where: { user_id: payout.user_id },
          });

          await tx.walletAccount.update({
            where: { user_id: payout.user_id },
            data: { balance: { increment: payout.amount } },
          });

          await tx.transaction.create({
            data: {
              user_id: payout.user_id,
              type: 'CREDIT',
              amount: payout.amount,
              balance_before: parseFloat(wallet.balance),
              balance_after: parseFloat(wallet.balance) + parseFloat(payout.amount),
              description: `Payout reversal — transfer failed`,
              reference: `REV-${reference}`,
              metadata: { payout_id: payout.id, reason },
            },
          });

          await tx.notification.create({
            data: {
              user_id: payout.user_id,
              title: 'Payout Failed — Refunded',
              body: `Your withdrawal of ₦${parseFloat(payout.amount).toLocaleString()} failed. The amount has been returned to your wallet.`,
              type: 'PAYOUT_FAILED',
              data: { payout_id: payout.id },
            },
          });
        });
      }
    }
  } catch (err) {
    console.error('Webhook processing error:', err);
  }
});

export default router;
