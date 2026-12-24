import { makeCrud } from '../../../../utils/crud.js';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { sendResponse } from '../../../../utils/response.js';
import { ProductCategory, Product, Coupon, ProductReview, cleanVariants, variantStock } from '../models/catalog.model.js';
import { refreshProductRating } from '../../services/review.service.js';
import { Order } from '../models/order.model.js';
import { applyOrderStatus } from '../../services/order.service.js';
import { withGst, round2 } from '../../../../core/pricing/pricing.service.js';

export const productCategories = makeCrud(ProductCategory, { search: ['name'], filters: ['active', 'parent'], populate: [{ path: 'parent', select: 'name' }], sort: { name: 1 } });

/** A category that is still in use is not deleted: its products and subcategories would be left without one. */
export const removeCategory = async (req, res, next) => {
  try {
    const id = req.params.id;
    if (await Product.exists({ category: id })) throw new ApiError(409, 'This category still has products. Move or delete them first.');
    if (await ProductCategory.exists({ parent: id })) throw new ApiError(409, 'This category still has subcategories. Delete them first.');
    return productCategories.remove(req, res, next);
  } catch (e) { return next(e); }
};
export const products = makeCrud(Product, {
  search: ['name', 'sku', 'vendorName'],
  filters: ['category', 'vendorName', 'vendorId', 'sellerType', 'approval', 'active'],
  populate: [{ path: 'category', select: 'name' }],
});
// Variants are cleaned here, and a product with options keeps its total stock equal to the sum of the options.
const prepareProduct = (req) => {
  const b = req.body || {};
  const variants = cleanVariants(b.variants);
  if (variants) { b.variants = variants; if (variants.length) b.stock = variantStock(variants); }
  if (b.gstPercent === '' || b.gstPercent === undefined) { if ('gstPercent' in b) b.gstPercent = null; } else b.gstPercent = Math.min(100, Math.max(0, Number(b.gstPercent) || 0));
  for (const k of ['rating', 'reviewCount']) delete b[k]; // computed from reviews
};
for (const op of ['create', 'update']) {
  const original = products[op];
  products[op] = (req, res, next) => { try { prepareProduct(req); } catch (e) { return next(e); } return original(req, res, next); };
}

export const productReviews = asyncHandler(async (req, res) => {
  const items = await ProductReview.find({ product: req.params.id }).sort({ createdAt: -1 }).limit(100).lean();
  sendResponse(res, 200, 'OK', { items, total: items.length });
});

export const removeProductReview = asyncHandler(async (req, res) => {
  const r = await ProductReview.findOneAndDelete({ _id: req.params.reviewId, product: req.params.id });
  if (!r) throw new ApiError(404, 'Review not found');
  await refreshProductRating(req.params.id);
  sendResponse(res, 200, 'Review removed', {});
});

export const coupons = makeCrud(Coupon, { search: ['code'], filters: ['type', 'active'] });
export const orders = makeCrud(Order, { search: ['orderId', 'customerName', 'customerPhone', 'awb'], filters: ['status', 'paymentMethod', 'paymentStatus'] });

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  await applyOrderStatus(order, req.body || {});
  sendResponse(res, 200, 'Order updated', order);
});

export const dashboard = asyncHandler(async (_req, res) => {
  const now = new Date();
  const monthsBack = 6;
  const from = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1);
  const valid = { status: { $nin: ['cancelled', 'returned'] } };

  const [orderCount, productCount, lowStock, pendingOrders, returnRequests, pendingProducts, sales, monthly, recentOrders] = await Promise.all([
    Order.countDocuments(),
    Product.countDocuments({ active: true }),
    Product.countDocuments({ stock: { $lt: 5 }, active: true }),
    Order.countDocuments({ status: 'placed' }),
    Order.countDocuments({ status: 'return_requested' }),
    Product.countDocuments({ approval: 'pending' }),
    Order.aggregate([{ $match: valid }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.aggregate([
      { $match: { ...valid, createdAt: { $gte: from } } },
      { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, total: { $sum: '$total' } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const byKey = new Map(monthly.map((r) => [`${r._id.y}-${r._id.m}`, r.total]));
  const salesByMonth = Array.from({ length: monthsBack }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1 - i), 1);
    return { label: d.toLocaleString('en', { month: 'short' }), value: byKey.get(`${d.getFullYear()}-${d.getMonth() + 1}`) || 0 };
  });

  sendResponse(res, 200, 'OK', {
    totals: { orders: orderCount, products: productCount, lowStock, pendingOrders, returnRequests, pendingProducts, sales: sales[0]?.total || 0 },
    salesByMonth,
    recentOrders,
  });
});

/**
 * GST report: for every GST rate, the taxable value and the tax collected on orders in a date range
 * (cancelled and returned orders are left out). ?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
export const taxReport = asyncHandler(async (req, res) => {
  const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(`${v}T00:00:00`) : null);
  const from = day(req.query.from) || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const to = day(req.query.to) ? new Date(day(req.query.to).getTime() + 86_400_000) : new Date();
  const orders = await Order.find({ status: { $nin: ['cancelled', 'returned'] }, createdAt: { $gte: from, $lt: to } }).lean();
  const rates = new Map();
  const totals = { orders: orders.length, sales: 0, taxable: 0, gst: 0, shipping: 0, codCharge: 0, platformFee: 0, discount: 0, grandTotal: 0 };
  for (const o of orders) {
    const subtotal = o.subtotal || o.items.reduce((s, i) => s + i.price * i.qty, 0);
    totals.sales += subtotal; totals.shipping += o.shipping || 0; totals.codCharge += o.codCharge || 0; totals.platformFee += o.platformFee || 0; totals.discount += o.discount || 0; totals.grandTotal += o.total;
    for (const i of o.items) {
      const gross = i.price * i.qty;
      const after = subtotal > 0 ? gross - ((o.discount || 0) * gross) / subtotal : gross;
      const g = withGst(after, i.gstPercent || 0, o.gstInclusive);
      const key = i.gstPercent || 0;
      const r = rates.get(key) || { rate: key, orders: new Set(), items: 0, taxable: 0, gst: 0 };
      r.orders.add(String(o._id)); r.items += i.qty; r.taxable += g.net; r.gst += g.gst;
      rates.set(key, r);
      totals.taxable += g.net; totals.gst += g.gst;
    }
  }
  const rows = [...rates.values()].sort((a, b) => a.rate - b.rate).map((r) => ({ rate: r.rate, orders: r.orders.size, items: r.items, taxable: round2(r.taxable), gst: round2(r.gst) }));
  for (const k of Object.keys(totals)) totals[k] = round2(totals[k]);
  sendResponse(res, 200, 'OK', { from: from.toISOString().slice(0, 10), to: new Date(to.getTime() - 1).toISOString().slice(0, 10), rows, totals });
});
