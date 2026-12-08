const express = require('express');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, CACHE_KEYS } = require('../utils/cache');

const router = express.Router();

// GET /api/v1/doctors (Public - cached for 60s with X-Cache header)
router.get('/', async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(CACHE_KEYS.DOCTORS_ALL);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(CACHE_KEYS.DOCTORS_ALL, doctors);

    res.set('X-Cache', 'MISS');
    res.status(200).json({
      success: true,
      data: doctors,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/doctors/:id (Doctor only - toggle isAvailable & invalidate cache)
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate cached doctor list so next GET reflects updated availability
    cache.del(CACHE_KEYS.DOCTORS_ALL);

    res.status(200).json({
      success: true,
      data: doctor,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
