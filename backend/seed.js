const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const DOCTORS_SEED = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Deshmukh',
    specialization: 'Orthopedics',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Nair',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Neurology',
    consultationFee: 1000,
    isAvailable: false,
  },
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    for (const docData of DOCTORS_SEED) {
      await Doctor.findOneAndUpdate(
        { name: docData.name },
        { $setOnInsert: docData },
        { upsert: true, new: true }
      );
    }

    const doctorEmail = 'doctor@medislot.com';
    const doctorHashedPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: doctorEmail },
      {
        $set: {
          name: 'Dr. Ananya Mehta',
          email: doctorEmail,
          password: doctorHashedPassword,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true }
    );
    console.log('Seeded doctor account: doctor@medislot.com / Doctor@123');

    const patientEmail = 'patient@medislot.com';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Aarav Sharma',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456780',
        role: 'patient',
      });
      console.log('Seeded patient account: patient@medislot.com / Patient@123');
    }

    const totalDoctors = await Doctor.countDocuments();
    console.log(`Seeding complete. Total doctors in database: ${totalDoctors}`);
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
}

seedDatabase();
