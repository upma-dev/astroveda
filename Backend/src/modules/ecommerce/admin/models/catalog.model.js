import mongoose from 'mongoose';

const { Schema } = mongoose;

export const ProductCategory = mongoose.model(
  'ProductCategory',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      parent: { type: Schema.Types.ObjectId, ref: 'ProductCategory', default: null }, // null = top-level, otherwise subcategory
      imageUrl: { type: String, default: '' },
      // Rates for every product in this category (a subcategory inherits its parent's). Empty = use the store default.
      gstPercent: { type: Number, default: null, min: 0, max: 100 },
      commissionPercent: { type: Number, default: null, min: 0, max: 100 }, // platform commission on vendor sales
      returnWindowDays: { type: Number, default: null, min: 0, max: 60 }, // 0 = not returnable
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

export const Product = mongoose.model(
  'Product',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      sku: { type: String, trim: true, index: true },
      category: { type: Schema.Types.ObjectId, ref: 'ProductCategory', required: true },
      vendorName: { type: String, default: 'Admin Store', trim: true },
      vendorId: { type: Schema.Types.ObjectId, ref: 'Astrologer', default: null, index: true },
      sellerType: { type: String, enum: ['store', 'vendor', 'astrologer'], default: 'store' }, // who listed it; astrologer products show a "Verified Astrologer" badge
      price: { type: Number, required: true, min: 0 },
      mrp: { type: Number, default: 0, min: 0 },
      stock: { type: Number, default: 0, min: 0 },
      imageUrl: { type: String, default: '' },
      description: { type: String, default: '' },
      gstPercent: { type: Number, default: null, min: 0, max: 100 }, // null = the store's default GST (Price Management)
      // colour / size / material options; each can carry its own stock, price, SKU and photo
      variants: [
        {
          label: { type: String, default: 'Colour', trim: true, maxlength: 30 },
          value: { type: String, required: true, trim: true, maxlength: 60 },
          colorHex: { type: String, default: '' },
          price: { type: Number, default: 0, min: 0 }, // 0 = same as the product price
          stock: { type: Number, default: 0, min: 0 },
          sku: { type: String, default: '', trim: true },
          imageUrl: { type: String, default: '' },
        },
      ],
      rating: { type: Number, default: 0, min: 0, max: 5 },
      reviewCount: { type: Number, default: 0, min: 0 },
      approval: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' }, // vendor-listed products need approval
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

export const ProductReview = mongoose.model(
  'ProductReview',
  new Schema(
    {
      product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
      customerName: { type: String, default: '' },
      rating: { type: Number, required: true, min: 1, max: 5 },
      text: { type: String, default: '', maxlength: 600 },
      images: { type: [String], default: [] }, // up to 3 photos from the buyer
    },
    { timestamps: true }
  ).index({ product: 1, customer: 1 }, { unique: true })
);

const HEX = /^#[0-9a-fA-F]{6}$/;
/** Cleans the variants sent by the admin / vendor form and works out the total stock from them. */
export const cleanVariants = (input) => {
  if (!Array.isArray(input)) return undefined;
  const out = input.slice(0, 40).filter((v) => v && String(v.value || '').trim()).map((v) => ({
    ...(/^[a-f0-9]{24}$/i.test(String(v._id || '')) ? { _id: v._id } : {}),
    label: String(v.label || 'Colour').trim().slice(0, 30) || 'Colour',
    value: String(v.value).trim().slice(0, 60),
    colorHex: HEX.test(String(v.colorHex || '')) ? v.colorHex : '',
    price: Math.max(0, Number(v.price) || 0),
    stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
    sku: String(v.sku || '').trim().slice(0, 40),
    imageUrl: typeof v.imageUrl === 'string' && /^(\/|https?:\/\/)/.test(v.imageUrl) ? v.imageUrl : '',
  }));
  return out;
};
export const variantStock = (variants) => variants.reduce((n, v) => n + v.stock, 0);

export const Coupon = mongoose.model(
  'Coupon',
  new Schema(
    {
      code: { type: String, required: true, unique: true, uppercase: true, trim: true },
      type: { type: String, enum: ['percent', 'flat', 'referral'], default: 'percent' },
      value: { type: Number, required: true, min: 0 },
      minOrder: { type: Number, default: 0, min: 0 },
      maxUses: { type: Number, default: 0, min: 0 }, // 0 = unlimited
      uses: { type: Number, default: 0, min: 0 },
      expiresAt: { type: String, default: '' },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);
