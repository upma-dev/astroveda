import { ApiError } from '../../utils/ApiError.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { debitWallet, creditWallet, logTransaction } from './wallet.service.js';

/**
 * Takes `amount` from the wallet (nothing when 0), runs `work`, and gives the money back if it fails. The transaction
 * is written only after success. An ApiError thrown by `work` reaches the person; any other error shows `failed`.
 */
export async function paidFor(customerId, amount, reference, failed, work) {
  if (amount > 0) await debitWallet(customerId, amount);
  let customer;
  let result;
  try {
    customer = await Customer.findById(customerId).select('name phone').lean();
    result = await work({ amount, customer });
  } catch (e) {
    if (amount > 0) await creditWallet(customerId, amount);
    const back = amount > 0 ? ' Your money is back in the wallet.' : '';
    if (e instanceof ApiError) throw new ApiError(e.statusCode, `${e.message}${back}`);
    console.error(`${reference}:`, e.message);
    throw new ApiError(502, `${failed}${back} Please try again.`);
  }
  if (amount > 0) await logTransaction({ module: 'astrology', customer: customerId, customerName: customer?.name || '', type: 'report', method: 'wallet', amount, status: 'success', reference });
  return result;
}
