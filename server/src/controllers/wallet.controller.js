import bcrypt from 'bcryptjs';
import { prisma } from '../services/prisma.js';
import { paystackVerifyAccount, paystackTransfer, paystackCreateTransferRecipient } from '../services/paystack.js';
import { AppError } from '../utils/AppError.js';

/**
 * GET /api/wallet/balance
 */
export const getBalance = async (req, res, next) => {
  try {
    const wallet = await prisma.walletAccount.findUnique({
      where: { user_id: req.user.id },
    });
    if (!wallet) throw new AppError('Wallet not found', 404);

    res.json({
      success: true,
      data: {
        balance: parseFloat(wallet.balance),
        currency: wallet.currency,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/wallet/transactions
 */
export const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type, start_date, end_date } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { user_id: req.user.id };
    if (type) where.type = type;
    if (start_date || end_date) {
      where.created_at = {};
      if (start_date) where.created_at.gte = new Date(start_date);
      if (end_date) where.created_at.lte = new Date(end_date);
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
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
 * POST /api/wallet/add-bank
 * Verify and save a bank account using Paystack account lookup
 */
export const addBankAccount = async (req, res, next) => {
  try {
    const { bank_name, bank_code, account_number } = req.body;

    const verification = await paystackVerifyAccount(account_number, bank_code);
    if (!verification.status) {
      throw new AppError('Could not verify bank account. Please check the details.', 400);
    }

    const account_name = verification.data.account_name;

    const existing = await prisma.bankAccount.findFirst({
      where: { user_id: req.user.id, account_number, bank_code },
    });
    if (existing) throw new AppError('Bank account already saved', 400);

    const count = await prisma.bankAccount.count({ where: { user_id: req.user.id } });

    const bank = await prisma.bankAccount.create({
      data: {
        user_id: req.user.id,
        bank_name,
        bank_code,
        account_number,
        account_name,
        is_default: count === 0,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Bank account added successfully',
      data: { bank_account: bank },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/wallet/banks
 */
export const getBankAccounts = async (req, res, next) => {
  try {
    const banks = await prisma.bankAccount.findMany({
      where: { user_id: req.user.id },
      orderBy: [{ is_default: 'desc' }, { created_at: 'desc' }],
    });
    res.json({ success: true, data: { bank_accounts: banks } });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/wallet/banks/:id
 */
export const deleteBankAccount = async (req, res, next) => {
  try {
    const bank = await prisma.bankAccount.findFirst({
      where: { id: req.params.id, user_id: req.user.id },
    });
    if (!bank) throw new AppError('Bank account not found', 404);

    await prisma.bankAccount.delete({ where: { id: bank.id } });
    res.json({ success: true, message: 'Bank account removed' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/wallet/withdraw
 * Withdraw to bank with PIN verification
 */
export const withdraw = async (req, res, next) => {
  try {
    const { amount, bank_account_id, pin } = req.body;
    const userId = req.user.id;
    const withdrawAmount = parseFloat(amount);
    const FEE = 100;

    if (withdrawAmount < 1000) throw new AppError('Minimum withdrawal is ₦1,000', 400);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    const pinValid = await bcrypt.compare(pin, user.pin_hash);
    if (!pinValid) throw new AppError('Incorrect PIN', 401);

    const wallet = await prisma.walletAccount.findUnique({ where: { user_id: userId } });
    const totalDeduction = withdrawAmount + FEE;

    if (parseFloat(wallet.balance) < totalDeduction) {
      throw new AppError(`Insufficient balance. You need ₦${totalDeduction.toLocaleString()} (including ₦${FEE} fee)`, 400);
    }

    const bank = await prisma.bankAccount.findFirst({
      where: { id: bank_account_id, user_id: userId },
    });
    if (!bank) throw new AppError('Bank account not found', 404);

    const recipient = await paystackCreateTransferRecipient({
      name: bank.account_name,
      account_number: bank.account_number,
      bank_code: bank.bank_code,
    });

    const reference = `WD-${userId.slice(0, 6)}-${Date.now()}`;

    await prisma.$transaction(async (tx) => {
      await tx.walletAccount.update({
        where: { user_id: userId },
        data: { balance: { decrement: totalDeduction } },
      });

      const balanceBefore = parseFloat(wallet.balance);

      await tx.transaction.create({
        data: {
          user_id: userId,
          type: 'DEBIT',
          amount: withdrawAmount,
          balance_before: balanceBefore,
          balance_after: balanceBefore - withdrawAmount,
          description: `Withdrawal to ${bank.bank_name} - ${bank.account_number.slice(-4)}`,
          reference,
          metadata: { bank_account_id, bank_name: bank.bank_name },
        },
      });

      await tx.transaction.create({
        data: {
          user_id: userId,
          type: 'FEE',
          amount: FEE,
          balance_before: balanceBefore - withdrawAmount,
          balance_after: balanceBefore - totalDeduction,
          description: 'Withdrawal processing fee',
          reference: `FEE-${reference}`,
        },
      });
    });

    const transfer = await paystackTransfer({
      amount: withdrawAmount * 100,
      recipient: recipient.data.recipient_code,
      reason: `Withdrawal - ${reference}`,
      reference,
    });

    await prisma.payout.create({
      data: {
        user_id: userId,
        trade_id: req.body.trade_id || null,
        amount: withdrawAmount,
        bank_account_id,
        paystack_reference: reference,
        paystack_transfer_code: transfer.data?.transfer_code,
        status: transfer.data?.status === 'success' ? 'COMPLETED' : 'PROCESSING',
      },
    });

    res.json({
      success: true,
      message: `₦${withdrawAmount.toLocaleString()} withdrawal initiated`,
      data: { reference, amount: withdrawAmount, fee: FEE },
    });
  } catch (err) {
    next(err);
  }
};
