import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { SIGNS } from '../../../utils/jyotish.js';
import { topicInput, yearlyPage, isMuhurat, editMuhurat } from '../../../utils/yearly.js';
import { YearlyRashifal, MuhuratDate } from '../../astrology/admin/models/astroContent.model.js';
import { resolvePlace } from '../places.js';

/** Yearly pages, free for every signed-in user. Birth details come in the body, never in the address. */
export const yearly = asyncHandler(async (req, res) => {
  const topic = String(req.params.topic);
  const needs = topicInput(topic);
  if (!needs) throw new ApiError(404, 'Page not found');
  const body = req.body || {};
  const now = new Date().getFullYear();
  const year = Number(body.year) || now;
  if (!Number.isInteger(year) || year < now - 1 || year > now + 2) throw new ApiError(400, 'This year is not available');

  const signIdx = SIGNS.indexOf(body.sign);
  if (needs === 'sign' && signIdx < 0) throw new ApiError(400, 'Please choose a sign');

  let person = null;
  if (needs === 'dob' || needs === 'birth') {
    const dob = String(body.dob || '').slice(0, 10);
    const time = String(body.time || '').slice(0, 5);
    const place = needs === 'birth' ? await resolvePlace(body.place) : null;
    if (needs === 'birth' && body.place && !place) throw new ApiError(400, 'Please choose the place of birth from the list');
    if (topic === 'varshphal' && !(time && place)) throw new ApiError(400, 'Varshphal needs the time and place of birth');
    person = { dob, time, place };
  }
  let page = yearlyPage(topic, year, { signIdx: signIdx < 0 ? null : signIdx, person });
  if (!page) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  // what the astrologer wrote or changed in the admin panel comes on top of the calculated page
  if (needs === 'sign') {
    const own = await YearlyRashifal.findOne({ topic, sign: body.sign, year }).sort({ updatedAt: -1 }).lean();
    if (own) page = { ...page, sections: [{ ...page.sections[0], text: own.content }, ...page.sections.slice(1)] };
  }
  if (isMuhurat(topic)) page = editMuhurat(page, topic, year, await MuhuratDate.find({ ceremony: topic }).sort({ updatedAt: 1 }).lean());
  sendResponse(res, 200, 'OK', page);
});
