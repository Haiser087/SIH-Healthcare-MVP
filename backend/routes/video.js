import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { 
  getVideoCallSession,
  startVideoCallSession,
  endVideoCallSession,
  getVideoCallHistory,
  updateVideoCallFeedback,
  getActiveVideoCall,
  sendVideoCallInvitation
} from '../controllers/videoController.js';
import { 
  validateObjectIdParam, 
  validateVideoCallStart, 
  validateVideoCallEnd,
  validateFeedback
} from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Get or create video call session for an appointment
router.get('/session/:appointmentId', validateObjectIdParam('appointmentId'), getVideoCallSession);

// Start a video call session
router.post('/session/:appointmentId/start', validateObjectIdParam('appointmentId'), validateVideoCallStart, startVideoCallSession);

// End a video call session
router.post('/session/:appointmentId/end', validateObjectIdParam('appointmentId'), validateVideoCallEnd, endVideoCallSession);

// Get video call history
router.get('/history', getVideoCallHistory);

// Get active video call for current user
router.get('/active', getActiveVideoCall);

// Send video call invitation
router.post('/invite/:appointmentId', validateObjectIdParam('appointmentId'), sendVideoCallInvitation);

// Update video call feedback
router.post('/feedback/:appointmentId', validateObjectIdParam('appointmentId'), validateFeedback, updateVideoCallFeedback);

export default router;
