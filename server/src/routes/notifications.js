import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../services/prisma.js';

export const notificationRouter = Router();
notificationRouter.use(authenticate);

notificationRouter.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [notifications, unread_count] = await Promise.all([
      prisma.notification.findMany({
        where: { user_id: req.user.id },
        orderBy: { created_at: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.notification.count({ where: { user_id: req.user.id, is_read: false } }),
    ]);

    res.json({ success: true, data: { notifications, unread_count } });
  } catch (err) { next(err); }
});

notificationRouter.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { user_id: req.user.id, is_read: false },
      data: { is_read: true },
    });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) { next(err); }
});

notificationRouter.patch('/:id/read', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: req.params.id, user_id: req.user.id },
      data: { is_read: true },
    });
    res.json({ success: true });
  } catch (err) { next(err); }
});

/* ─── REFERRALS ─── */
export const referralRouter = Router();
referralRouter.use(authenticate);

referralRouter.get('/stats', async (req, res, next) => {
  try {
    const [total, paid, pending] = await Promise.all([
      prisma.referral.count({ where: { referrer_id: req.user.id } }),
      prisma.referral.aggregate({
        where: { referrer_id: req.user.id, is_paid: true },
        _sum: { bonus_amount: true },
      }),
      prisma.referral.count({ where: { referrer_id: req.user.id, is_paid: false } }),
    ]);

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { referral_code: true },
    });

    res.json({
      success: true,
      data: {
        referral_code: user.referral_code,
        referral_link: `${process.env.FRONTEND_URL}/register?ref=${user.referral_code}`,
        total_referrals: total,
        total_earned: parseFloat(paid._sum.bonus_amount || 0),
        pending_count: pending,
      },
    });
  } catch (err) { next(err); }
});

referralRouter.get('/history', async (req, res, next) => {
  try {
    const referrals = await prisma.referral.findMany({
      where: { referrer_id: req.user.id },
      include: {
        referred: { select: { full_name: true, phone: true, created_at: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: { referrals } });
  } catch (err) { next(err); }
});
