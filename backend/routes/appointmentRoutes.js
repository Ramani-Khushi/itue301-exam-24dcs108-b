const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { STATUS_TRANSITIONS } = require('../utils/constants');

const router = express.Router();

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable.',
        });
      }

      // Prevent double booking for the same doctor, date, and non-cancelled slot
      const existingAppointment = await Appointment.findOne({
        doctorId,
        date,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existingAppointment) {
        return res.status(409).json({
          success: false,
          message: `Slot ${timeSlot} on ${date.toISOString().slice(0, 10)} is already booked for ${doctor.name}.`,
        });
      }

      // Server-side fee calculation (80% rounded for video visits)
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointmentNo = `MS${Date.now().toString().slice(-6)}${Math.floor(
        100 + Math.random() * 900
      )}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      // Emit background SMS reminder event without blocking the 201 response
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });

      res.status(201).json({
        success: true,
        message: 'Appointment booked successfully.',
        data: appointment,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/v1/appointments/my (Patient only)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name specialization'
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}". Only "booked" appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only - forward-only workflow)
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found.',
        });
      }

      const nextStatus = STATUS_TRANSITIONS[appointment.status];
      if (!nextStatus) {
        return res.status(400).json({
          success: false,
          message: `Appointment is already "${appointment.status}" and cannot be advanced further.`,
        });
      }

      // If caller provides a target status, enforce strict single-step forward transition
      if (req.body && req.body.status && req.body.status !== nextStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${appointment.status}" to "${req.body.status}". Next allowed status is "${nextStatus}".`,
        });
      }

      appointment.status = nextStatus;
      await appointment.save();

      res.status(200).json({
        success: true,
        message: `Appointment status updated to "${nextStatus}".`,
        data: appointment,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
