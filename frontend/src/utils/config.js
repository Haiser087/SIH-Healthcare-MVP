// Configuration file for the application

export const API_CONFIG = {
  BASE_URL: 'http://localhost:5000',
  ENDPOINTS: {
    AUTH: '/api/auth',
    USERS: '/api/users',
    DOCTORS: '/api/doctors',
    APPOINTMENTS: '/api/appointments',
    VIDEO: '/api/video',
    ADMIN: '/api/admin',
    PAYMENTS: '/api/payments',
    REPORTS: '/api/reports'
  }
};

export const SOCKET_CONFIG = {
  URL: 'http://localhost:5000',
  OPTIONS: {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
    timeout: 20000
  }
};

export const WEBRTC_CONFIG = {
  ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ],
  MEDIA_CONSTRAINTS: {
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user'
    },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  }
};

export const APP_CONFIG = {
  NAME: 'HealthCare+',
  VERSION: '1.0.0',
  DESCRIPTION: 'Healthcare Management System with Video Consultation',
  FEATURES: {
    VIDEO_CALLS: true,
    CHAT: true,
    APPOINTMENTS: true,
    PAYMENTS: true,
    ADMIN_PANEL: true
  }
};

// Environment-specific configurations
export const isDevelopment = process.env.NODE_ENV === 'development';
export const isProduction = process.env.NODE_ENV === 'production';

// Default export with all configs
export default {
  API: API_CONFIG,
  SOCKET: SOCKET_CONFIG,
  WEBRTC: WEBRTC_CONFIG,
  APP: APP_CONFIG,
  isDevelopment,
  isProduction
};
