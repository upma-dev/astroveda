import { Notification } from './notification.model.js';
import { emitTo } from '../../realtime/socket.js';
import { pushNotifications } from './push.js';

/**
 * Saves a notification and pushes it live to the recipient's open apps (they play the notification sound).
 * Never throws: a failed notification must not break the business action that triggered it.
 */
export const notify = async ({ role, id = null, title, body = '', link = '', type = 'general' }) => {
  try {
    const doc = await Notification.create({ recipientRole: role, recipientId: role === 'ADMIN' ? null : id, title, body, link, type });
    emitTo(role, id, 'notification', doc.toObject());
    pushNotifications([doc.toObject()]);
  } catch (e) {
    console.error('notify failed:', e.message);
  }
};
