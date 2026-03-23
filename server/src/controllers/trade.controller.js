import { prisma } from '../services/prisma.js';
import { redis } from '../services/redis.js';
import { uploadImage } from '../services/cloudinary.js';
import { sendNotification } from '../services/firebase.js';
import { createCreditTransaction } from '../services/wallet.js';
import { AppError } from '../utils/AppError.js';

/**
 * POST /api/trades/submit
 * Submit a new gift card trade
 */
export const submitTrade = async (req, res, next) => {
  try {
    const { card_brand_id, card_type, denomination, quantity, ecode } = req.body;
    const userId = req.user.id;

    if (req.user.kyc_status !== 'VERIFIED') {
      throw new AppError('KYC verification required before trading', 403);
    }

    const rate = await prisma.cardRate.findFirst({
      where: {
        card_brand_id,
        card_type,
        denomination: parseFloat(denomination),
        is_active: true,
      },
    });
    if (!rate) throw new AppError('No active rate found for this card configuration', 400);

    let card_image_url = null;
    if (req.file) {
      const result = await uploadImage(req.file.buffer, {
        folder: 'trades',
        public_id: `trade_${userId}_${Date.now()}`,
      });
      card_image_url = result.secure_url;
    }

    if (!card_image_url && !ecode) {
      throw new AppError('Either card image or eCode is required', 400);
    }

    const qty = parseInt(quantity) || 1;
    const naira_amount = parseFloat(denomination) * parseFloat(rate.rate_per_dollar) * qty;

    const trade = await prisma.trade.create({
      data: {
        user_id: userId,
        card_brand_id,
        card_type,
        denomination: parseFloat(denomination),
        quantity: qty,
        card_image_url,
        ecode: ecode || null,
        naira_amount,
        rate_used: rate.rate_per_dollar,
        status: 'PENDING',
      },
      include: { card_brand: true },
    });

    await prisma.notification.create({
      data: {
        user_id: userId,
        title: 'Trade Submitted',
        body: `Your ${trade.card_brand.name} $${denomination} trade is under review.`,
        type: 'TRADE_SUBMITTED',
        data: { trade_id: trade.id },
      },
    });

    await sendNotification(userId, {
      title: 'Trade Submitted ✅',
      body: `Your ${trade.card_brand.name} $${denomination} trade is under review. Expected: ₦${naira_amount.toLocaleString()}`,
      data: { type: 'TRADE_SUBMITTED', trade_id: trade.id },
    });

    const io = req.app.get('io');
    io.to(`user:${userId}`).emit('trade:update', { trade_id: trade.id, status: 'PENDING' });

    res.status(201).json({
      success: true,
      message: 'Trade submitted successfully',
      data: { trade },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trades
 * Get user's trades with pagination
 */
export const getUserTrades = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, start_date, end_date } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { user_id: req.user.id };
    if (status) where.status = status;
    if (start_date || end_date) {
      where.created_at = {};
      if (start_date) where.created_at.gte = new Date(start_date);
      if (end_date) where.created_at.lte = new Date(end_date);
    }

    const [trades, total] = await Promise.all([
      prisma.trade.findMany({
        where,
        include: { card_brand: { select: { name: true, logo_url: true } } },
        orderBy: { created_at: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.trade.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        trades,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trades/active
 */
export const getActiveTrades = async (req, res, next) => {
  try {
    const trades = await prisma.trade.findMany({
      where: {
        user_id: req.user.id,
        status: { in: ['PENDING', 'PROCESSING'] },
      },
      include: { card_brand: { select: { name: true, logo_url: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({ success: true, data: { trades } });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trades/:id
 */
export const getTradeById = async (req, res, next) => {
  try {
    const trade = await prisma.trade.findFirst({
      where: { id: req.params.id, user_id: req.user.id },
      include: {
        card_brand: true,
        payout: true,
      },
    });
    if (!trade) throw new AppError('Trade not found', 404);
    res.json({ success: true, data: { trade } });
  } catch (err) {
    next(err);
  }
};

/* ─── ADMIN TRADE CONTROLLERS ─────────────────────── */

/**
 * GET /api/admin/trades/pending
 */
export const adminGetPendingTrades = async (req, res, next) => {
  try {
    const trades = await prisma.trade.findMany({
      where: { status: { in: ['PENDING', 'PROCESSING'] } },
      include: {
        user: { select: { id: true, full_name: true, phone: true, kyc_status: true } },
        card_brand: true,
      },
      orderBy: { created_at: 'asc' },
    });
    res.json({ success: true, data: { trades } });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/trades/:id/approve
 */
export const adminApproveTrade = async (req, res, next) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    const trade = await prisma.trade.findUnique({ where: { id } });
    if (!trade) throw new AppError('Trade not found', 404);
    if (trade.status !== 'PENDING' && trade.status !== 'PROCESSING') {
      throw new AppError('Trade cannot be approved in its current state', 400);
    }

    const updatedTrade = await prisma.$transaction(async (tx) => {
      const t = await tx.trade.update({
        where: { id },
        data: {
          status: 'APPROVED',
          processed_by: adminId,
          processed_at: new Date(),
        },
      });

      await createCreditTransaction(tx, {
        user_id: trade.user_id,
        amount: trade.naira_amount,
        description: `Gift card trade approved - ${trade.id.slice(0, 8).toUpperCase()}`,
        metadata: { trade_id: trade.id },
      });

      await tx.notification.create({
        data: {
          user_id: trade.user_id,
          title: 'Trade Approved! 🎉',
          body: `Your trade has been approved. ₦${parseFloat(trade.naira_amount).toLocaleString()} has been credited to your wallet.`,
          type: 'TRADE_APPROVED',
          data: { trade_id: trade.id },
        },
      });

      return t;
    });

    await sendNotification(trade.user_id, {
      title: 'Trade Approved! 🎉',
      body: `₦${parseFloat(trade.naira_amount).toLocaleString()} has been credited to your wallet.`,
      data: { type: 'TRADE_APPROVED', trade_id: trade.id },
    });

    const io = req.app.get('io');
    io.to(`user:${trade.user_id}`).emit('trade:update', {
      trade_id: trade.id,
      status: 'APPROVED',
      naira_amount: trade.naira_amount,
    });

    res.json({ success: true, message: 'Trade approved and wallet credited', data: { trade: updatedTrade } });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/trades/:id/reject
 */
export const adminRejectTrade = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    const adminId = req.user.id;

    if (!admin_note) throw new AppError('Rejection reason is required', 400);

    const trade = await prisma.trade.findUnique({ where: { id } });
    if (!trade) throw new AppError('Trade not found', 404);
    if (!['PENDING', 'PROCESSING'].includes(trade.status)) {
      throw new AppError('Trade cannot be rejected in its current state', 400);
    }

    const updatedTrade = await prisma.trade.update({
      where: { id },
      data: {
        status: 'REJECTED',
        admin_note,
        processed_by: adminId,
        processed_at: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        user_id: trade.user_id,
        title: 'Trade Rejected',
        body: `Your trade was rejected. Reason: ${admin_note}`,
        type: 'TRADE_REJECTED',
        data: { trade_id: trade.id },
      },
    });

    await sendNotification(trade.user_id, {
      title: 'Trade Update',
      body: `Your trade was rejected. Reason: ${admin_note}`,
      data: { type: 'TRADE_REJECTED', trade_id: trade.id },
    });

    const io = req.app.get('io');
    io.to(`user:${trade.user_id}`).emit('trade:update', {
      trade_id: trade.id,
      status: 'REJECTED',
      admin_note,
    });

    res.json({ success: true, message: 'Trade rejected', data: { trade: updatedTrade } });
  } catch (err) {
    next(err);
  }
};
