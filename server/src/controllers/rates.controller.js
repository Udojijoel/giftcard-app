import { prisma } from '../services/prisma.js';
import { redis } from '../services/redis.js';
import { AppError } from '../utils/AppError.js';

const RATES_CACHE_KEY = 'rates:all';
const RATES_TTL = 300; // 5 minutes

/**
 * GET /api/rates
 * Returns all active rates, cached in Redis for 5 minutes
 */
export const getAllRates = async (req, res, next) => {
  try {
    const cached = await redis.get(RATES_CACHE_KEY);
    if (cached) {
      return res.json({
        success: true,
        cached: true,
        data: JSON.parse(cached),
      });
    }

    const brands = await prisma.cardBrand.findMany({
      where: { is_active: true },
      include: {
        rates: {
          where: { is_active: true },
          orderBy: { denomination: 'asc' },
        },
      },
      orderBy: { sort_order: 'asc' },
    });

    const formatted = brands.map((brand) => ({
      id: brand.id,
      name: brand.name,
      logo_url: brand.logo_url,
      rates: brand.rates.map((r) => ({
        id: r.id,
        card_type: r.card_type,
        denomination: parseFloat(r.denomination),
        rate_per_dollar: parseFloat(r.rate_per_dollar),
        naira_value: parseFloat(r.denomination) * parseFloat(r.rate_per_dollar),
      })),
    }));

    await redis.setex(RATES_CACHE_KEY, RATES_TTL, JSON.stringify(formatted));

    res.json({ success: true, cached: false, data: formatted });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/rates/:brandId
 */
export const getRatesByBrand = async (req, res, next) => {
  try {
    const cacheKey = `rates:brand:${req.params.brandId}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ success: true, cached: true, data: JSON.parse(cached) });
    }

    const brand = await prisma.cardBrand.findUnique({
      where: { id: req.params.brandId, is_active: true },
      include: {
        rates: { where: { is_active: true }, orderBy: { denomination: 'asc' } },
      },
    });
    if (!brand) throw new AppError('Card brand not found', 404);

    const data = {
      id: brand.id,
      name: brand.name,
      logo_url: brand.logo_url,
      rates: brand.rates.map((r) => ({
        id: r.id,
        card_type: r.card_type,
        denomination: parseFloat(r.denomination),
        rate_per_dollar: parseFloat(r.rate_per_dollar),
        naira_value: parseFloat(r.denomination) * parseFloat(r.rate_per_dollar),
      })),
    };

    await redis.setex(cacheKey, RATES_TTL, JSON.stringify(data));
    res.json({ success: true, cached: false, data });
  } catch (err) {
    next(err);
  }
};

/** Invalidate rates cache — call after admin updates rates */
export const invalidateRatesCache = async () => {
  const keys = await redis.keys('rates:*');
  if (keys.length) await redis.del(...keys);
};

/* ─── ADMIN RATE CONTROLLERS ───────────────────────── */

/**
 * GET /api/admin/rates
 */
export const adminGetRates = async (req, res, next) => {
  try {
    const rates = await prisma.cardRate.findMany({
      include: { card_brand: true },
      orderBy: [{ card_brand: { name: 'asc' } }, { denomination: 'asc' }],
    });
    res.json({ success: true, data: { rates } });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/rates
 */
export const adminCreateRate = async (req, res, next) => {
  try {
    const { card_brand_id, card_type, denomination, rate_per_dollar } = req.body;

    const rate = await prisma.cardRate.upsert({
      where: {
        card_brand_id_card_type_denomination: {
          card_brand_id,
          card_type,
          denomination: parseFloat(denomination),
        },
      },
      create: {
        card_brand_id,
        card_type,
        denomination: parseFloat(denomination),
        rate_per_dollar: parseFloat(rate_per_dollar),
      },
      update: {
        rate_per_dollar: parseFloat(rate_per_dollar),
        is_active: true,
      },
    });

    await invalidateRatesCache();
    res.status(201).json({ success: true, message: 'Rate saved', data: { rate } });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/rates/:id
 */
export const adminUpdateRate = async (req, res, next) => {
  try {
    const { rate_per_dollar, is_active } = req.body;

    const rate = await prisma.cardRate.update({
      where: { id: req.params.id },
      data: {
        ...(rate_per_dollar !== undefined && { rate_per_dollar: parseFloat(rate_per_dollar) }),
        ...(is_active !== undefined && { is_active }),
      },
    });

    await invalidateRatesCache();
    res.json({ success: true, message: 'Rate updated', data: { rate } });
  } catch (err) {
    next(err);
  }
};
