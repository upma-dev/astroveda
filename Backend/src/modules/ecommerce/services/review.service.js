import mongoose from 'mongoose';
import { Product, ProductReview } from '../admin/models/catalog.model.js';
import { Order } from '../admin/models/order.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { notify } from '../../../core/notifications/notify.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { isOwnImage } from '../../uploads/upload.controller.js';

/** What a shopper may know about the seller: only astrologers are named (with a "verified" badge); vendor / store names stay hidden. */
export const publicSeller = (p) => {
  if (p.sellerType === 'astrologer') return p;
  delete p.vendorName;
  delete p.sellerType;
  return p;
};

export const refreshProductRating = async (productId) => {
  const [agg] = await ProductReview.aggregate([{ $match: { product: new mongoose.Types.ObjectId(String(productId)) } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  await Product.updateOne({ _id: productId }, { $set: { rating: agg ? Math.round(agg.avg * 10) / 10 : 0, reviewCount: agg?.n || 0 } });
};

/** Product page data: details, options, rating, the latest reviews, and whether this customer may review it. */
export const productDetail = async (productId, customerId) => {
  if (!mongoose.isValidObjectId(productId)) throw new ApiError(404, 'Product not found');
  const p = await Product.findOne({ _id: productId, active: true, approval: 'approved' }).select('-vendorId -sku').populate('category', 'name').lean();
  if (!p) throw new ApiError(404, 'Product not found');
  const [reviews, bought, mine] = await Promise.all([
    ProductReview.find({ product: p._id }).sort({ createdAt: -1 }).limit(20).select('customerName rating text images createdAt').lean(),
    Order.exists({ customer: customerId, status: 'delivered', 'items.product': p._id }),
    ProductReview.exists({ product: p._id, customer: customerId }),
  ]);
  p.variants = (p.variants || []).map(({ sku, ...v }) => v);
  publicSeller(p);
  return { ...p, reviews, canReview: Boolean(bought) && !mine };
};

export const reviewProduct = async (productId, customerId, ratingRaw, text, photos) => {
  const rating = Number(ratingRaw);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be 1 to 5');
  if (!mongoose.isValidObjectId(productId)) throw new ApiError(404, 'Product not found');
  if (!(await Order.exists({ customer: customerId, status: 'delivered', 'items.product': productId }))) throw new ApiError(403, 'You can review a product after it is delivered');
  const customer = await Customer.findById(customerId).select('name');
  const images = (Array.isArray(photos) ? photos : []).filter(isOwnImage).slice(0, 3);
  try {
    await ProductReview.create({ product: productId, customer: customerId, customerName: customer?.name || 'Customer', rating, text: String(text || '').trim().slice(0, 600), images });
  } catch (e) {
    if (e.code === 11000) throw new ApiError(409, 'You have already reviewed this product');
    throw e;
  }
  await refreshProductRating(productId);
  const p = await Product.findById(productId).select('name');
  await notify({ role: 'ADMIN', type: 'review', title: `New ${rating}★ product review`, body: `${customer?.name}: ${p?.name}`, link: '/admin/ecommerce/products' });
};
