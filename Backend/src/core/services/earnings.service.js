import { Payout } from '../../modules/astrology/admin/models/finance.model.js';

/** Adds a sale to the vendor's open (pending) payout, creating it when needed. */
export const accrueEarning = async ({ vendorId, vendorName, module, amount, percent }) => {
  const commission = Math.round(amount * percent) / 100;
  await Payout.findOneAndUpdate(
    { vendorId, module, status: 'pending' },
    { $setOnInsert: { vendorName }, $inc: { earned: amount, commission, payable: amount - commission } },
    { upsert: true }
  );
};

/** Adds one delivery's pay to the delivery boy's open payout. A payout already asked for stays as it is. */
export const accrueRiderPay = async ({ partnerId, name, amount }) => {
  await Payout.findOneAndUpdate(
    { deliveryPartner: partnerId, module: 'delivery', status: 'pending', withdrawalRequested: false },
    { $setOnInsert: { vendorName: name }, $inc: { earned: amount, payable: amount } },
    { upsert: true }
  );
};
