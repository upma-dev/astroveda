/** Mongoose plugin: the named nested fields are stored encrypted and read back as normal text, also with .lean(). */
import { encryptText, decryptText } from './crypto.js';

export const encryptedFields = (schema, { parent, fields }) => {
  const seal = (obj) => { if (obj) for (const f of fields) if (obj[f]) obj[f] = encryptText(obj[f]); };
  const open = (doc) => { const obj = doc?.[parent]; if (obj) for (const f of fields) if (obj[f]) obj[f] = decryptText(obj[f]); };
  const openAll = (res) => (Array.isArray(res) ? res.forEach(open) : open(res));

  schema.pre('save', function () { seal(this[parent]); });
  schema.post('save', open);
  schema.pre(['updateOne', 'updateMany', 'findOneAndUpdate'], function () {
    const update = this.getUpdate() || {};
    for (const set of [update, update.$set]) {
      if (!set) continue;
      seal(set[parent]);
      for (const f of fields) if (set[`${parent}.${f}`]) set[`${parent}.${f}`] = encryptText(set[`${parent}.${f}`]);
    }
  });
  schema.post(['find', 'findOne', 'findOneAndUpdate'], openAll);
};
