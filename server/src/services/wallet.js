import { AppError } from '../utils/AppError.js';

/** Create wallet for a new user inside a transaction */
export const createWallet = async (tx, userId) => {
  return tx.walletAccount.create({
    data: { user_id: userId, balance: 0, currency: 'NGN' },
  });
};

/** Credit wallet and create transaction record inside a transaction */
export const createCreditTransaction = async (tx, { user_id, amount, description, metadata }) => {
  const wallet = await tx.walletAccount.findUnique({ where: { user_id } });
  if (!wallet) throw new AppError('Wallet not found', 404);

  const balanceBefore = parseFloat(wallet.balance);
  const balanceAfter = balanceBefore + parseFloat(amount);

  await tx.walletAccount.update({
    where: { user_id },
    data: { balance: { increment: parseFloat(amount) } },
  });

  return tx.transaction.create({
    data: {
      user_id,
      type: 'CREDIT',
      amount: parseFloat(amount),
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      description,
      metadata: metadata || {},
    },
  });
};
