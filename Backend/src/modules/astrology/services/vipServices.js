/** Categories the admin keeps for subscribers (Admin > Categories > Who can use it). Everybody sees them and their services, with a VIP mark; only someone with a running plan can open and book them. */
import { AstroCategory } from '../admin/models/astroCategory.model.js';
import { AstroService } from '../admin/models/astroContent.model.js';
import { isMember } from '../../../core/services/entitlements.service.js';

/** What this person may use: `isVip(service)`, `isLocked(service)` (VIP, and this person has no running plan) and the same for a category: `isLockedCategory(name)`. */
export const vipAccess = async (customerId) => {
  const [categories, member] = await Promise.all([AstroCategory.distinct('name', { access: 'subscribers' }), isMember(customerId)]);
  const vip = new Set(categories.length ? await AstroService.distinct('name', { category: { $in: categories } }) : []);
  return { isVip: (name) => vip.has(name), isLocked: (name) => vip.has(name) && !member, isLockedCategory: (name) => categories.includes(name) && !member };
};

/** The services on sale in the admin's order, each marked `vip` and `locked` for this person. */
export const servicesFor = async (customerId, filter = {}) => {
  const [services, { isVip, isLocked }] = await Promise.all([
    AstroService.find({ active: true, ...filter }).select('name tagline imageUrl icon category price').sort({ sortOrder: 1, name: 1 }).limit(300).lean(),
    vipAccess(customerId),
  ]);
  return services.map((s) => ({ ...s, vip: isVip(s.name), locked: isLocked(s.name) }));
};
