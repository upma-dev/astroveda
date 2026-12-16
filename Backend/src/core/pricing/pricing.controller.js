import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import { getPricing, savePricing } from './pricing.service.js';
import { mailReady } from '../mail/mail.service.js';

export const adminGetPricing = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', { ...(await getPricing()), mailConfigured: mailReady() }));
export const adminPutPricing = asyncHandler(async (req, res) => sendResponse(res, 200, 'Price settings saved', { ...(await savePricing(req.body && typeof req.body === 'object' ? req.body : {})), mailConfigured: mailReady() }));
