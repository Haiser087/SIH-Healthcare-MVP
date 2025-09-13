import rateLimit from 'express-rate-limit';
import MongoStore from 'rate-limit-mongo';

// MongoDB store for rate limiting (to work across multiple server instances)
const mongoStore = new MongoStore({
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcaredb',
  collectionName: 'rateLimits',
  expireTimeMs: 15 * 60 * 1000 // 15 minutes
});

// General API rate limiting
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later',
    retryAfter: 15 * 60 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: mongoStore
});

// Strict rate limiting for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login attempts per windowMs
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later',
    retryAfter: 15 * 60
  },
  skipSuccessfulRequests: true, // Don't count successful requests
  store: mongoStore
});

// Video call rate limiting
export const videoCallLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // Max 10 video call attempts per 5 minutes
  message: {
    success: false,
    message: 'Too many video call attempts, please wait before trying again',
    retryAfter: 5 * 60
  },
  store: mongoStore
});

// Chat message rate limiting
export const chatMessageLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Max 30 messages per minute
  message: {
    success: false,
    message: 'Too many messages, please slow down',
    retryAfter: 60
  },
  store: mongoStore
});

// File upload rate limiting
export const fileUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Max 20 file uploads per 15 minutes
  message: {
    success: false,
    message: 'Too many file uploads, please try again later',
    retryAfter: 15 * 60
  },
  store: mongoStore
});

// Password reset rate limiting
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Max 3 password reset attempts per hour
  message: {
    success: false,
    message: 'Too many password reset attempts, please try again later',
    retryAfter: 60 * 60
  },
  store: mongoStore
});

// Appointment booking rate limiting
export const appointmentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Max 5 appointment bookings per 15 minutes
  message: {
    success: false,
    message: 'Too many appointment booking attempts, please try again later',
    retryAfter: 15 * 60
  },
  store: mongoStore
});

// Prescription rate limiting (for doctors)
export const prescriptionLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // Max 10 prescriptions per 5 minutes
  message: {
    success: false,
    message: 'Too many prescription attempts, please wait before trying again',
    retryAfter: 5 * 60
  },
  store: mongoStore
});

// Admin operations rate limiting
export const adminLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 100, // Max 100 admin operations per 5 minutes
  message: {
    success: false,
    message: 'Too many admin operations, please try again later',
    retryAfter: 5 * 60
  },
  store: mongoStore
});

// Payment processing rate limiting
export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // Max 3 payment attempts per 15 minutes
  message: {
    success: false,
    message: 'Too many payment attempts, please try again later',
    retryAfter: 15 * 60
  },
  store: mongoStore
});

// Create custom rate limiter
export const createCustomLimiter = (options) => {
  return rateLimit({
    store: mongoStore,
    ...options
  });
};

// Rate limiter collection for easy access
export const rateLimiter = {
  api: apiLimiter,
  auth: authLimiter,
  videoCall: videoCallLimiter,
  chatMessage: chatMessageLimiter,
  fileUpload: fileUploadLimiter,
  passwordReset: passwordResetLimiter,
  appointment: appointmentLimiter,
  prescription: prescriptionLimiter,
  admin: adminLimiter,
  payment: paymentLimiter,
  custom: createCustomLimiter
};

export default rateLimiter;
