import express from 'express';
import { mountCrud } from '../../../../utils/crud.js';
import * as c from '../controllers/ecommerce.controller.js';
// Money records are shared with the astrology module (filter by `module=ecommerce`).
import { transactions, payouts, settlePayout } from '../../../astrology/admin/controllers/astrology.controller.js';

import { supportAdmin } from '../../support/support.js';

const router = express.Router();

router.use('/support', supportAdmin);
router.get('/dashboard', c.dashboard);
router.get('/tax-report', c.taxReport);

mountCrud(router, '/categories', { ...c.productCategories, remove: c.removeCategory });
mountCrud(router, '/products', c.products);
mountCrud(router, '/coupons', c.coupons);
mountCrud(router, '/orders', c.orders, { update: false, remove: false });
mountCrud(router, '/transactions', transactions, { create: false, update: false, remove: false });
mountCrud(router, '/payouts', payouts, { create: false, update: false, remove: false });

router.get('/products/:id/reviews', c.productReviews);
router.delete('/products/:id/reviews/:reviewId', c.removeProductReview);
router.post('/orders/:id/status', c.updateOrderStatus);
router.post('/payouts/:id/settle', settlePayout);

export default router;
