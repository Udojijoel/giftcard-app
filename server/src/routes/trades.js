import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as tradeController from '../controllers/trade.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, and WebP images are allowed'), false);
  },
});

const submitSchema = z.object({
  card_brand_id: z.string().min(1),
  card_type: z.enum(['Physical Card', 'eCode', 'Receipt']),
  denomination: z.string().regex(/^\d+(\.\d+)?$/),
  quantity: z.string().regex(/^\d+$/).optional(),
  ecode: z.string().optional(),
});

router.use(authenticate);

router.post('/submit', upload.single('card_image'), validate(submitSchema), tradeController.submitTrade);
router.get('/', tradeController.getUserTrades);
router.get('/active', tradeController.getActiveTrades);
router.get('/:id', tradeController.getTradeById);

export default router;
