import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as tradeController from '../controllers/trade.controller.js';
import * as ratesController from '../controllers/rates.controller.js';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/dashboard/stats', async (req, res, next) => {
  try {
    const { prisma } = await import('../services/prisma.js');
    const today = new Date(); today.setHours(0, 0, 0, 0);

    const [
      tradesToday, volumeToday, pendingCount, totalUsers,
      totalTrades, totalVolume,
    ] = await Promise.all([
      prisma.trade.count({ where: { created_at: { gte: today } } }),
      prisma.trade.aggregate({ where: { created_at: { gte: today }, status: { in: ['APPROVED', 'PAID'] } }, _sum: { naira_amount: true } }),
      prisma.trade.count({ where: { status: { in: ['PENDING', 'PROCESSING'] } } }),
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.trade.count(),
      prisma.trade.aggregate({ where: { status: { in: ['APPROVED', 'PAID'] } }, _sum: { naira_amount: true } }),
    ]);

    res.json({
      success: true,
      data: {
        trades_today: tradesToday,
        volume_today: parseFloat(volumeToday._sum.naira_amount || 0),
        pending_count: pendingCount,
        total_users: totalUsers,
        total_trades: totalTrades,
        total_volume: parseFloat(totalVolume._sum.naira_amount || 0),
      },
    });
  } catch (err) { next(err); }
});

router.get('/trades/pending', tradeController.adminGetPendingTrades);
router.patch('/trades/:id/approve', tradeController.adminApproveTrade);
router.patch('/trades/:id/reject', validate(z.object({ admin_note: z.string().min(5) })), tradeController.adminRejectTrade);
router.get('/trades', tradeController.getUserTrades);

router.get('/rates', ratesController.adminGetRates);
router.post('/rates', validate(z.object({
  card_brand_id: z.string(), card_type: z.string(),
  denomination: z.number().positive(), rate_per_dollar: z.number().positive(),
})), ratesController.adminCreateRate);
router.patch('/rates/:id', ratesController.adminUpdateRate);

router.get('/users', async (req, res, next) => {
  try {
    const { prisma } = await import('../services/prisma.js');
    const { page = 1, limit = 50, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = search
      ? { OR: [{ full_name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }] }
      : {};
    const [users, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take: parseInt(limit), orderBy: { created_at: 'desc' },
        select: { id: true, full_name: true, phone: true, email: true, kyc_status: true, is_frozen: true, created_at: true, role: true } }),
      prisma.user.count({ where }),
    ]);
    res.json({ success: true, data: { users, total } });
  } catch (err) { next(err); }
});

router.patch('/users/:id/freeze', async (req, res, next) => {
  try {
    const { prisma } = await import('../services/prisma.js');
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return next(new (await import('../utils/AppError.js')).AppError('User not found', 404));
    const updated = await prisma.user.update({ where: { id: req.params.id }, data: { is_frozen: !user.is_frozen } });
    res.json({ success: true, message: updated.is_frozen ? 'Account frozen' : 'Account unfrozen', data: { is_frozen: updated.is_frozen } });
  } catch (err) { next(err); }
});

router.get('/support/tickets', async (req, res, next) => {
  try {
    const { prisma } = await import('../services/prisma.js');
    const tickets = await prisma.supportTicket.findMany({
      include: { user: { select: { full_name: true, phone: true } }, messages: { orderBy: { created_at: 'desc' }, take: 1 } },
      orderBy: { updated_at: 'desc' },
    });
    res.json({ success: true, data: { tickets } });
  } catch (err) { next(err); }
});

router.post('/support/tickets/:id/reply', async (req, res, next) => {
  try {
    const { prisma } = await import('../services/prisma.js');
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message required' });

    const msg = await prisma.supportMessage.create({
      data: { ticket_id: req.params.id, sender_id: req.user.id, message },
    });
    await prisma.supportTicket.update({ where: { id: req.params.id }, data: { status: 'IN_PROGRESS', updated_at: new Date() } });

    const io = req.app.get('io');
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    io.to(`user:${ticket.user_id}`).emit('support:message', { ticket_id: req.params.id, message: msg });

    res.json({ success: true, data: { message: msg } });
  } catch (err) { next(err); }
});

export default router;
