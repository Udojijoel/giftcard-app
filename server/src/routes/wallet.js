import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as walletController from '../controllers/wallet.controller.js';

const router = Router();
router.use(authenticate);

router.get('/balance', walletController.getBalance);
router.get('/transactions', walletController.getTransactions);
router.get('/banks', walletController.getBankAccounts);

router.post('/add-bank', validate(z.object({
  bank_name: z.string().min(2),
  bank_code: z.string().min(3),
  account_number: z.string().length(10),
})), walletController.addBankAccount);

router.delete('/banks/:id', walletController.deleteBankAccount);

router.post('/withdraw', validate(z.object({
  amount: z.number().min(1000, 'Minimum withdrawal is ₦1,000'),
  bank_account_id: z.string().min(1),
  pin: z.string().length(6).regex(/^\d+$/),
})), walletController.withdraw);

export default router;
