import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Transaction } from '../../modules/astrology/admin/models/finance.model.js';
import { ApiError } from '../../utils/ApiError.js';

/** Atomically removes money from a wallet; throws 402 when the balance is too low. */
export const debitWallet = async (customerId, amount) => {
  const r = await Customer.updateOne({ _id: customerId, walletBalance: { $gte: amount } }, { $inc: { walletBalance: -amount } });
  if (!r.modifiedCount) throw new ApiError(402, 'Insufficient wallet balance. Please add money to your wallet.');
};

export const creditWallet = (customerId, amount) => Customer.updateOne({ _id: customerId }, { $inc: { walletBalance: amount } });

export const logTransaction = (data) => Transaction.create(data);
