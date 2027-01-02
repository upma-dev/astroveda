/** Who can use each shortcut of the home screen (Admin > Astrology > Home Icons & Images): everyone, or only the holders of the plans the admin picked. */
import { Setting } from '../../core/settings/setting.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { heldPlans } from '../../core/services/entitlements.service.js';
import { SubscriptionPlan } from '../astrology/admin/models/subscription.model.js';

export const SHORTCUT_KEYS = ['kundli', 'milan', 'rashifal', 'predictions', 'daily'];

/**
 * Only the shortcuts kept for plan holders are listed, e.g. { kundli: { vip: true, locked: true, plans: ['Gold'] } }.
 * `locked`: this person holds none of its plans. `plans`: the names of those on sale, to tell the person what to purchase.
 */
export const shortcutAccess = async (customerId) => {
  const saved = (await Setting.findOne({ key: 'astrology.shortcuts' }).lean())?.value?.access || {};
  const rules = SHORTCUT_KEYS.map((key) => [key, (Array.isArray(saved[key]) ? saved[key] : []).filter((id) => /^[a-f\d]{24}$/i.test(id))]).filter(([, ids]) => ids.length);
  if (!rules.length) return {};
  const [held, plans] = await Promise.all([
    heldPlans(customerId),
    SubscriptionPlan.find({ _id: { $in: rules.flatMap(([, ids]) => ids) }, audience: 'user', active: true }).select('name').sort({ sortOrder: 1, createdAt: 1 }).lean(),
  ]);
  return Object.fromEntries(rules.map(([key, ids]) => [key, { vip: true, locked: !ids.some((id) => held.has(id)), plans: plans.filter((p) => ids.includes(String(p._id))).map((p) => p.name) }]));
};

/** Stops a request for a shortcut that this person's plan does not include. */
export const mustOpen = async (customerId, key) => {
  if ((await shortcutAccess(customerId))[key]?.locked) throw new ApiError(403, 'This is for VIP members. Please purchase a membership plan to use it.');
};
