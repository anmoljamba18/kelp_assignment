import { setDeep } from './helpers.js';

export function buildObjectFromRow(headers, rowFields) {
  const obj = {};
  headers.forEach((header, idx) => {
    const value = rowFields[idx] !== undefined ? rowFields[idx].trim() : '';
    const path = header.split('.');
    setDeep(obj, path, value);
  });
  return obj;
}

export function extractDbRecord(obj) {
  const firstName = obj?.name?.firstName ?? '';
  const lastName  = obj?.name?.lastName ?? '';
  const fullName = `${firstName} ${lastName}`.trim();

  const ageRaw = obj?.age ?? null;
  const age = ageRaw !== null && ageRaw !== '' ? Number(ageRaw) : null;
  if (age === null || Number.isNaN(age)) throw new Error('Invalid or missing age');

  const address = obj.address ? obj.address : null;

  const additional = {};
  Object.keys(obj).forEach(k => {
    if (k === 'name' || k === 'age' || k === 'address') return;
    additional[k] = obj[k];
  });

  return {
    name: fullName || null,
    age,
    address,
    additional_info: Object.keys(additional).length ? additional : null
  };
}
