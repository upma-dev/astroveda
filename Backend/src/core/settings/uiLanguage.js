/** The language each signed-in person (user, partner or admin) chose for the app, so it is the same on every visit and device. */
import mongoose from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const UiLanguage = mongoose.model('UiLanguage', new mongoose.Schema({
  owner: { type: String, required: true, unique: true },
  lang: { type: String, required: true },
}, { timestamps: true }));

/** Ids of those of these people who chose English. */
export const englishReaders = async (ids) => new Set(await UiLanguage.distinct('owner', { owner: { $in: ids.map(String) }, lang: 'en' }));

export const getUiLanguage = asyncHandler(async (req, res) => {
  const row = await UiLanguage.findOne({ owner: req.user.sub }).lean();
  sendResponse(res, 200, 'OK', { lang: row?.lang || '' });
});

export const putUiLanguage = asyncHandler(async (req, res) => {
  const lang = String(req.body?.lang || '');
  if (!/^[a-z]{2}(-[A-Z]{2})?$/.test(lang)) throw new ApiError(400, 'Unknown language');
  await UiLanguage.updateOne({ owner: req.user.sub }, { $set: { lang } }, { upsert: true });
  sendResponse(res, 200, 'Saved', { lang });
});
