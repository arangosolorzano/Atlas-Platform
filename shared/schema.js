// Single source of truth for the inspection record schema.
// Imported by both the frontend (src/) and the Cloudflare Worker (worker/),
// so the form, the status logic and the Google Sheets columns never drift apart.
//
// To adapt Atlas to a different kind of property (offices, hotel, school,
// warehouse, rental units...), edit the option lists and CHECK_FIELDS below.
// Each field's `column` is the header written to row 1 of the sheet.

export const SPACE_TYPES = [
  'Office', 'Meeting Room', 'Bedroom', 'Bathroom', 'Kitchen',
  'Common Area', 'Classroom', 'Storage', 'Technical Room', 'Other'
];

export const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Urgent'];

export const CHECK_RESULTS = ['Pass', 'Maintenance', 'N/A'];

// Pass / Maintenance / N/A condition checks: [key, label].
export const CHECK_FIELDS = [
  ['doors', 'Doors & Locks'],
  ['walls', 'Walls & Ceiling'],
  ['floor', 'Flooring'],
  ['windows', 'Windows & Blinds'],
  ['lighting', 'Lighting & Electrical'],
  ['hvac', 'Heating & Air Conditioning'],
  ['plumbing', 'Plumbing'],
  ['furniture', 'Furniture & Fixtures'],
  ['safety', 'Safety Equipment'],
  ['cleanliness', 'Cleanliness']
];

// Fields that must be filled for an inspection to count as Complete.
export const STATUS_FIELDS = ['spaceType', ...CHECK_FIELDS.map(([k]) => k)];

// Full record layout, in sheet-column order: [key, column header].
export const COLUMNS = [
  ['id', 'Record ID'],
  ['area', 'Area'],
  ['room', 'Room'],
  ['spaceType', 'Space Type'],
  ...CHECK_FIELDS,
  ['assets', 'Assets'],
  ['status', 'Overall Status'],
  ['priority', 'Maintenance Priority'],
  ['notes', 'Notes'],
  ['inspector', 'Inspector'],
  ['inspectionDate', 'Inspection Date'],
  ['updatedAt', 'Updated At'],
  ['photoUrl', 'Photo URL']
];

export const HEADERS = COLUMNS.map(([, h]) => h);

export function blankRecord(area, room) {
  const record = Object.fromEntries(COLUMNS.map(([k]) => [k, '']));
  return { ...record, id: `${area}-${room}`, area, room, status: 'Pending' };
}

export function computedStatus(record) {
  const values = STATUS_FIELDS.map(k => record[k]);
  if (values.some(v => v === 'Maintenance')) return 'Maintenance';
  const filled = values.filter(v => v !== '' && v != null).length;
  if (filled === 0) return 'Pending';
  if (filled < STATUS_FIELDS.length) return 'In Progress';
  return 'Complete';
}

// Converts a sheet row to a record using the row-1 headers actually present,
// so columns are matched by name rather than position.
export function rowToRecord(headerRow, row) {
  const byHeader = {};
  headerRow.forEach((h, i) => { byHeader[h] = row[i] ?? ''; });
  const record = Object.fromEntries(COLUMNS.map(([k, h]) => [k, byHeader[h] ?? '']));
  record.status = record.status || 'Pending';
  return record;
}

export function recordToRow(record) {
  return COLUMNS.map(([k]) => {
    if (k === 'updatedAt') return record.updatedAt || new Date().toISOString();
    if (k === 'photoUrl') return String(record.photoUrl || '').startsWith('data:') ? '' : record.photoUrl || '';
    return record[k] ?? '';
  });
}

// 1 -> A, 26 -> Z, 27 -> AA
export function columnLetter(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
