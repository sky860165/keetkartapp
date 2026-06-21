/**
 * Create Admin User Script
 * Creates super admin with keetkart0@gmail.com
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const logger = require('../utils/logger');

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('✅ Connected to database');

    const adminEmail = process.env.ADMIN_EMAIL || 'keetkart0@gmail.com';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      logger.info(`👤 Admin already exists: ${adminEmail}`);
      process.exit(0);
    }

    const admin = await User.create({
      name: 'Keetkart Super Admin',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || 'SuperSecureAdmin123!',
      passwordConfirm: process.env.ADMIN_PASSWORD || 'SuperSecureAdmin123!',
      role: 'superadmin',
      roles: ['buyer', 'admin', 'superadmin'],
      isEmailVerified: true,
      isPhoneVerified: true,
      isActive: true,
      isIdentityVerified: true,
      verificationStatus: 'verified',
      phone: process.env.ADMIN_PHONE || '+919876543210',
      preferences: {
        language: 'en',
        currency: 'INR',
        notifications: {
          email: true,
          sms: true,
          push: true,
          marketing: false,
        },
      },
    });

    logger.info('🎉 Super Admin created successfully!');
    logger.info(`📧 Email: ${admin.email}`);
    logger.info(`🔑 Role: ${admin.role}`);
    logger.info('✅ You can now login and manage Keetkart');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Failed to create admin:', error);
    process.exit(1);
  }
};

createAdmin();