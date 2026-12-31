import { Notification } from './notification.model.js';
import { addVideos } from './daily.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';

const scope = (req) => ({ recipientRole: req.user.role, recipientId: req.user.role === 'ADMIN' ? null : req.user.sub });

export const listNotifications = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find(scope(req)).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ ...scope(req), readAt: null }),
  ]);
  if (req.user.role === 'USER') await addVideos(req.user.sub, items).catch((e) => console.error('message video failed:', e.message)); // the list matters more
  sendResponse(res, 200, 'OK', { items, unread });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ ...scope(req), readAt: null }, { $set: { readAt: new Date() } });
  sendResponse(res, 200, 'OK', { unread: 0 });
});

export const markRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, ...scope(req) }, { $set: { readAt: new Date() } });
  sendResponse(res, 200, 'OK', {});
});

export const clearAll = asyncHandler(async (req, res) => {
  await Notification.deleteMany(scope(req));
  sendResponse(res, 200, 'Notifications cleared', { unread: 0 });
});
