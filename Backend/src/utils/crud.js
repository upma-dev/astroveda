import { asyncHandler } from './asyncHandler.js';
import { ApiError } from './ApiError.js';
import { sendResponse } from './response.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PROTECTED = ['_id', '__v', 'createdAt', 'updatedAt'];

const clean = (body = {}) => {
  const out = {};
  for (const [k, v] of Object.entries(body)) {
    if (PROTECTED.includes(k) || k.startsWith('$')) continue;
    out[k] = v;
  }
  return out;
};

/**
 * Builds list / get / create / update / remove handlers for a mongoose model.
 * opts.search    - string fields matched by ?search=
 * opts.filters   - fields that may be filtered by exact value (?status=active)
 * opts.populate  - populate spec passed to mongoose
 * opts.sort      - default sort
 */
export const makeCrud = (Model, { search = [], filters = [], populate = [], sort = { createdAt: -1 }, decorate } = {}) => ({
  list: asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const q = {};
    for (const f of filters) {
      const v = req.query[f];
      if (typeof v === 'string' && v !== '') q[f] = v;
    }
    if (typeof req.query.search === 'string' && req.query.search.trim() && search.length) {
      const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      q.$or = search.map((f) => ({ [f]: rx }));
    }
    const [items, total] = await Promise.all([
      Model.find(q).populate(populate).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Model.countDocuments(q),
    ]);
    if (decorate) await decorate(items); // adds figures worked out from other collections
    sendResponse(res, 200, 'OK', { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),

  get: asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id).populate(populate).lean();
    if (!doc) throw new ApiError(404, 'Record not found');
    sendResponse(res, 200, 'OK', doc);
  }),

  create: asyncHandler(async (req, res) => {
    const doc = await Model.create(clean(req.body));
    sendResponse(res, 201, 'Created', doc);
  }),

  update: asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, { $set: clean(req.body) }, { new: true, runValidators: true });
    if (!doc) throw new ApiError(404, 'Record not found');
    sendResponse(res, 200, 'Updated', doc);
  }),

  remove: asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw new ApiError(404, 'Record not found');
    sendResponse(res, 200, 'Deleted', { id: req.params.id });
  }),
});

/** Mounts the five handlers on a router at `path`. */
export const mountCrud = (router, path, crud, { create = true, update = true, remove = true } = {}) => {
  router.get(path, crud.list);
  router.get(`${path}/:id`, crud.get);
  if (create) router.post(path, crud.create);
  if (update) router.patch(`${path}/:id`, crud.update);
  if (remove) router.delete(`${path}/:id`, crud.remove);
};
