const mongoose = require('mongoose');
const {
  ALLOWED_TIME_SLOTS,
  VISIT_TYPES,
  parseUtcMidnightDate,
} = require('../utils/constants');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId.',
    });
  }

  const parsedDate = parseUtcMidnightDate(date);
  if (!parsedDate) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid date in YYYY-MM-DD format.',
    });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayUtc = new Date(`${todayStr}T00:00:00.000Z`);
  if (parsedDate < todayUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}.`,
    });
  }

  const selectedVisitType = visitType ?? 'in-person';
  if (!VISIT_TYPES.includes(selectedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid visitType. Must be "in-person" or "video".',
    });
  }

  req.validatedAppointment = {
    doctorId,
    date: parsedDate,
    timeSlot,
    visitType: selectedVisitType,
  };

  next();
};

module.exports = validateAppointment;
