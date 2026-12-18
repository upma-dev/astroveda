import { readControl } from './appControl.js';
import { getPricing } from '../pricing/pricing.service.js';
import { Setting } from './setting.model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import { AstroCategory } from '../../modules/astrology/admin/models/astroCategory.model.js';
import { AstroService } from '../../modules/astrology/admin/models/astroContent.model.js';

// Used until the admin sets their own images (Admin > Global > App customization > Login screens).
const DEFAULT_USER_IMAGES = ['/seed/store/yearly-horoscope.jpg', '/seed/store/navagraha-puja.jpg', '/seed/store/deep-daan.jpg'];
const DEFAULT_VENDOR_IMAGE = '/seed/store/blue-sapphire.jpg'; // sparkling gemstones
const DEFAULT_ASTROLOGER_IMAGE = '/seed/signup/gender.jpg'; // full moon

const isSafeUrl = (u) => typeof u === 'string' && /^(\/|https?:\/\/)/.test(u.trim());
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c.trim());

/** One palette per app side ({ brand, primary, accent }): only valid #rrggbb values survive, so the built-in colour applies for anything else. */
const cleanSides = (v = {}) => {
  const out = {};
  for (const section of ['astrology', 'shop', 'partner']) {
    const palette = {};
    for (const k of ['brand', 'primary', 'accent']) if (isHex(v?.[section]?.[k])) palette[k] = v[section][k].trim().toLowerCase();
    if (Object.keys(palette).length) out[section] = palette;
  }
  return out;
};

/** { light: {astrology, shop}, dark: {astrology, shop} }. The older single-palette shape is read as the light theme. */
const cleanTheme = (v = {}) => {
  const src = v?.light || v?.dark ? v : { light: v };
  const out = {};
  for (const mode of ['light', 'dark']) {
    const sides = cleanSides(src[mode]);
    if (Object.keys(sides).length) out[mode] = sides;
  }
  return out;
};

const cleanSlider = (v = {}) => {
  const s = Number(v.autoplaySeconds);
  return { autoplay: v.autoplay !== false && v.autoplay !== 'false', autoplaySeconds: Number.isFinite(s) ? Math.min(15, Math.max(2, s)) : 4.5 };
};

// the delivery boy's login page (Admin > Global > Delivery login); these apply until the admin changes them
export const DELIVERY_LOGIN = { photo: '/seed/brand/delivery-rider.jpg', badge: 'Delivery', headingTop: 'Deliver orders', headingGold: 'in your own area', welcome: 'Log in', showSteps: true, allowSignup: true };
export const deliveryLogin = (v = {}) => {
  const out = { ...DELIVERY_LOGIN };
  for (const k of ['badge', 'headingTop', 'headingGold', 'welcome']) if (typeof v[k] === 'string' && v[k].trim()) out[k] = v[k].trim().slice(0, 60);
  for (const k of ['showSteps', 'allowSignup']) if (v[k] !== undefined) out[k] = v[k] !== false && v[k] !== 'false';
  if (isSafeUrl(v.photo)) out.photo = v.photo.trim();
  return out;
};

/** Public: login-screen images, app colours and slider behaviour, all managed in Admin > Global > App customization. */
export const appConfig = asyncHandler(async (_req, res) => {
  const [look, theme, slider, delivery, branding, pricing] = await Promise.all([...['app.appearance', 'app.theme', 'app.slider', 'app.delivery', 'app.branding'].map((key) => Setting.findOne({ key }).lean()), getPricing()]);
  const logo = (k) => (isSafeUrl(branding?.value?.[k]) ? branding.value[k].trim() : '');
  const { name, gstin, address, phone, email } = pricing.business;
  const v = look?.value || {};
  const userImages = [v.userLoginImage1, v.userLoginImage2, v.userLoginImage3].filter(isSafeUrl);
  sendResponse(res, 200, 'OK', {
    control: await readControl(),
    logos: { user: logo('userLogo'), vendor: logo('vendorLogo'), admin: logo('adminLogo'), favicon: logo('favicon') },
    business: { name, gstin, address, phone, email },
    userLoginImages: userImages.length ? userImages : DEFAULT_USER_IMAGES,
    vendorLoginImage: isSafeUrl(v.vendorLoginImage) ? v.vendorLoginImage : DEFAULT_VENDOR_IMAGE,
    astrologerLoginImage: isSafeUrl(v.astrologerLoginImage) ? v.astrologerLoginImage : DEFAULT_ASTROLOGER_IMAGE,
    theme: cleanTheme(theme?.value),
    slider: cleanSlider(slider?.value),
    deliveryLogin: deliveryLogin(delivery?.value),
  });
});

/** Public: the choices on the partner registration form (specializations and services), needed before anyone has an account. */
export const partnerOptions = asyncHandler(async (_req, res) => {
  const [categories, services] = await Promise.all([
    AstroCategory.find({ active: true }).sort({ name: 1 }).select('name').lean(),
    AstroService.find({ active: true, type: 'Consultation' }).sort({ sortOrder: 1, name: 1 }).select('name').lean(),
  ]);
  sendResponse(res, 200, 'OK', { categories: categories.map((c) => c.name), services: services.map((s) => s.name) });
});
