import { Setting } from './setting.model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const KEY_RE = /^[a-z]+(\.[a-zA-Z0-9_-]+)+$/;
const checkKey = (key) => {
  if (!KEY_RE.test(key)) throw new ApiError(400, 'Invalid setting key');
};

export const getSetting = asyncHandler(async (req, res) => {
  checkKey(req.params.key);
  const doc = await Setting.findOne({ key: req.params.key }).lean();
  sendResponse(res, 200, 'OK', doc?.value ?? {});
});

export const putSetting = asyncHandler(async (req, res) => {
  checkKey(req.params.key);
  const value = req.body && typeof req.body === 'object' ? req.body : {};
  const doc = await Setting.findOneAndUpdate({ key: req.params.key }, { $set: { value } }, { new: true, upsert: true });
  sendResponse(res, 200, 'Saved', doc.value);
});
