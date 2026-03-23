import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { prisma } from '../services/prisma.js';
import { uploadImage } from '../services/cloudinary.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? cb(null, true) : cb(new Error('Images only'), false);
  },
});

router.get('/status', async (req, res, next) => {
  try {
    const kyc = await prisma.kYC.findUnique({ where: { user_id: req.user.id } });
    res.json({ success: true, data: { kyc, kyc_status: req.user.kyc_status } });
  } catch (err) { next(err); }
});

router.post('/submit',
  upload.fields([{ name: 'selfie', maxCount: 1 }, { name: 'id_card', maxCount: 1 }]),
  async (req, res, next) => {
    try {
      const { bvn, nin } = req.body;
      const userId = req.user.id;

      if (req.user.kyc_status === 'VERIFIED') throw new AppError('KYC already verified', 400);

      if (!req.files?.selfie?.[0] || !req.files?.id_card?.[0]) {
        throw new AppError('Both selfie and ID card photos are required', 400);
      }

      const [selfieResult, idResult] = await Promise.all([
        uploadImage(req.files.selfie[0].buffer, { folder: 'kyc/selfies' }),
        uploadImage(req.files.id_card[0].buffer, { folder: 'kyc/ids' }),
      ]);

      await prisma.$transaction(async (tx) => {
        await tx.kYC.upsert({
          where: { user_id: userId },
          create: {
            user_id: userId, bvn, nin,
            selfie_url: selfieResult.secure_url,
            id_card_url: idResult.secure_url,
            status: 'PENDING',
          },
          update: {
            bvn, nin,
            selfie_url: selfieResult.secure_url,
            id_card_url: idResult.secure_url,
            status: 'PENDING',
          },
        });
        await tx.user.update({
          where: { id: userId },
          data: { kyc_status: 'PENDING' },
        });
      });

      res.json({ success: true, message: 'KYC submitted for review. Usually verified within 24 hours.' });
    } catch (err) { next(err); }
  }
);

export default router;
