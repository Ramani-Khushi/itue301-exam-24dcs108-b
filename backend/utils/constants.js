const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = ['in-person', 'video'];

const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const STATUS_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Normalizes a YYYY-MM-DD or ISO date string to midnight UTC
 * so all bookings for the same calendar day compare equal.
 */
function parseUtcMidnightDate(dateInput) {
  if (!dateInput || typeof dateInput !== 'string') return null;
  const datePart = dateInput.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  const parsed = new Date(`${datePart}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  // Ensure calendar rollover (e.g. 2026-02-31) did not occur
  if (parsed.toISOString().slice(0, 10) !== datePart) return null;
  return parsed;
}

module.exports = {
  ALLOWED_TIME_SLOTS,
  VISIT_TYPES,
  APPOINTMENT_STATUSES,
  STATUS_TRANSITIONS,
  parseUtcMidnightDate,
};
