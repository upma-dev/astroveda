import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { SIGNS } from '../../../utils/jyotish.js';
import { topicInput, yearlyPage, isMuhurat, editMuhurat } from '../../../utils/yearly.js';
import { YearlyRashifal, MuhuratDate } from '../../astrology/admin/models/astroContent.model.js';
import { panchangInput, panchangTopic } from '../../../utils/panchang.js';
import { isReport, reportPage, loveWeek } from '../../../utils/reports.js';
import { resolvePlace } from '../places.js';

/** What the newer pages (panchang, birth reports, weekly love) need; the older yearly pages are in utils/yearly.js. */
const extraInput = (topic) => panchangInput(topic) || (isReport(topic) ? 'birth' : topic === 'love-week' ? 'sign' : null);
const todayIst = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** Yearly pages, free for every signed-in user. Birth details come in the body, never in the address. */
export const yearly = asyncHandler(async (req, res) => {
  const topic = String(req.params.topic);
  const extra = extraInput(topic);
  const needs = extra || topicInput(topic);
  if (!needs) throw new ApiError(404, 'Page not found');
  const body = req.body || {};
  const now = new Date().getFullYear();
  const year = Number(body.year) || now;
  if (!Number.isInteger(year) || year < now - 1 || year > now + 2) throw new ApiError(400, 'This year is not available');

  // panchang pages for a day or a month, at a place (New Delhi when none is given)
  if (panchangInput(topic) === 'date' || panchangInput(topic) === 'month') {
    const place = body.place ? await resolvePlace(body.place) : null;
    if (body.place && !place) throw new ApiError(400, 'Please choose the place from the list');
    const date = String(body.date || todayIst()).slice(0, 10);
    const month = String(body.month || date).slice(0, 7);
    const y = Number(month.slice(0, 4));
    if (!(y >= now - 2 && y <= now + 3)) throw new ApiError(400, 'This date is not available');
    const result = panchangTopic(topic, { date, month, place });
    if (!result) throw new ApiError(400, 'Please enter a valid date');
    return sendResponse(res, 200, 'OK', result);
  }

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
  let page = extra
    ? (isReport(topic) ? reportPage(topic, person) : topic === 'love-week' ? loveWeek(signIdx) : panchangTopic(topic, { year }))
    : yearlyPage(topic, year, { signIdx: signIdx < 0 ? null : signIdx, person });
  if (!page) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  if (extra) return sendResponse(res, 200, 'OK', page);
  // what the astrologer wrote or changed in the admin panel comes on top of the calculated page
  if (needs === 'sign') {
    const own = await YearlyRashifal.findOne({ topic, sign: body.sign, year }).sort({ updatedAt: -1 }).lean();
    if (own) page = { ...page, sections: [{ ...page.sections[0], text: own.content }, ...page.sections.slice(1)] };
  }
  if (isMuhurat(topic)) page = editMuhurat(page, topic, year, await MuhuratDate.find({ ceremony: topic }).sort({ updatedAt: 1 }).lean());
  sendResponse(res, 200, 'OK', page);
});
