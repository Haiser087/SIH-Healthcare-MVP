import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { 
  sendChatMessage,
  getChatHistory,
  getRecentChats,
  searchMessages,
  markMessageAsRead,
  editMessage,
  getUnreadCount,
  sendPrescription,
  downloadChatFile,
  uploadFile
} from '../controllers/chatController.js';
import { 
  validateObjectId, 
  validateChatMessage, 
  validatePrescription,
  validateMessageEdit
} from '../middleware/validation.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Send a chat message (with file upload support)
router.post('/appointment/:appointmentId/message', 
  rateLimiter.chatMessage, 
  uploadFile, 
  validateObjectId, 
  validateChatMessage, 
  sendChatMessage
);

// Get chat history for an appointment
router.get('/appointment/:appointmentId/history', 
  validateObjectId, 
  getChatHistory
);

// Get recent chat conversations
router.get('/recent', getRecentChats);

// Search messages in a specific chat
router.get('/appointment/:appointmentId/search', 
  validateObjectId, 
  searchMessages
);

// Mark message as read
router.put('/message/:messageId/read', 
  validateObjectId, 
  markMessageAsRead
);

// Edit a message
router.put('/message/:messageId/edit', 
  validateObjectId, 
  validateMessageEdit, 
  editMessage
);

// Get unread message count for appointment
router.get('/appointment/:appointmentId/unread', 
  validateObjectId, 
  getUnreadCount
);

// Send prescription via chat (doctors only)
router.post('/appointment/:appointmentId/prescription', 
  rateLimiter.prescription,
  validateObjectId, 
  validatePrescription, 
  sendPrescription
);

// Download chat file
router.get('/file/:messageId/download', 
  validateObjectId, 
  downloadChatFile
);

export default router;
