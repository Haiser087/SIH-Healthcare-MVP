import ChatMessage from '../models/ChatMessage.js';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/chat';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and documents are allowed.'));
    }
  }
});

export const uploadFile = upload.single('file');

// Send a chat message
export const sendChatMessage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { appointmentId } = req.params;
    const { message, messageType = 'text', priority = 'normal', replyTo } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;
    const userName = req.user.name;

    // Verify appointment and access
    const appointment = await Appointment.findById(appointmentId)
      .populate('doctorId')
      .populate('userId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check access
    const hasAccess = (userRole === 'doctor' && appointment.doctorId._id.toString() === userId) ||
                     (userRole === 'patient' && appointment.userId._id.toString() === userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    // Determine receiver
    const receiverId = userRole === 'doctor' ? appointment.userId._id : appointment.doctorId._id;
    const receiverRole = userRole === 'doctor' ? 'patient' : 'doctor';

    const roomId = `appointment-${appointmentId}`;

    // Prepare message content
    let content = { text: message };

    // Handle file upload
    if (req.file) {
      content = {
        file: {
          originalName: req.file.originalname,
          fileName: req.file.filename,
          filePath: req.file.path,
          fileSize: req.file.size,
          mimeType: req.file.mimetype
        }
      };
    }

    // Create chat message
    const chatMessage = new ChatMessage({
      roomId,
      appointmentId,
      sender: {
        userId,
        role: userRole,
        name: userName
      },
      receiver: {
        userId: receiverId,
        role: receiverRole
      },
      messageType: req.file ? 'file' : messageType,
      content,
      priority,
      metadata: {
        deviceInfo: req.headers['user-agent'],
        ipAddress: req.ip,
        replyTo
      }
    });

    await chatMessage.save();

    // Create notification for receiver
    await Notification.createChatMessage(
      chatMessage._id,
      userId,
      receiverId,
      receiverRole,
      req.file ? `📎 ${req.file.originalname}` : message
    );

    // Populate message for response
    const populatedMessage = await ChatMessage.findById(chatMessage._id)
      .populate('sender.userId', 'name profilePicture')
      .populate('receiver.userId', 'name profilePicture')
      .populate('metadata.replyTo');

    res.status(201).json({
      success: true,
      data: populatedMessage
    });
  } catch (error) {
    console.error('Send chat message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get chat history for an appointment
export const getChatHistory = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify appointment access
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    const hasAccess = (userRole === 'doctor' && appointment.doctorId.toString() === userId) ||
                     (userRole === 'patient' && appointment.userId.toString() === userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    const roomId = `appointment-${appointmentId}`;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await ChatMessage.getChatHistory(roomId, parseInt(limit), skip);
    const total = await ChatMessage.countDocuments({ roomId });

    // Mark messages as read for current user
    await ChatMessage.markRoomAsRead(userId, roomId);

    res.json({
      success: true,
      data: {
        messages,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chat history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get recent chat conversations
export const getRecentChats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10 } = req.query;

    const recentChats = await ChatMessage.getRecentChats(userId, parseInt(limit));

    res.json({
      success: true,
      data: recentChats
    });
  } catch (error) {
    console.error('Get recent chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recent chats',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Search messages in a chat
export const searchMessages = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { query, limit = 20 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters long'
      });
    }

    // Verify appointment access
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    const hasAccess = (userRole === 'doctor' && appointment.doctorId.toString() === userId) ||
                     (userRole === 'patient' && appointment.userId.toString() === userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    const roomId = `appointment-${appointmentId}`;
    const messages = await ChatMessage.searchMessages(roomId, query.trim(), parseInt(limit));

    res.json({
      success: true,
      data: {
        messages,
        query: query.trim(),
        total: messages.length
      }
    });
  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search messages',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Mark message as read
export const markMessageAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await ChatMessage.findById(messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the receiver
    if (message.receiver.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await message.markAsRead();

    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Mark message as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Edit a message
export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    const message = await ChatMessage.findById(messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender
    if (message.sender.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own messages'
      });
    }

    // Check if message is too old to edit (24 hours)
    const now = new Date();
    const messageAge = now - message.createdAt;
    if (messageAge > 24 * 60 * 60 * 1000) {
      return res.status(400).json({
        success: false,
        message: 'Message is too old to edit'
      });
    }

    await message.editMessage(content);

    res.json({
      success: true,
      data: message
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to edit message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get unread message count
export const getUnreadCount = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    const roomId = `appointment-${appointmentId}`;
    const unreadCount = await ChatMessage.getUnreadCount(userId, roomId);

    res.json({
      success: true,
      data: {
        unreadCount,
        roomId
      }
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get unread count',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Send prescription via chat
export const sendPrescription = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { medications, instructions, diagnosis } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;
    const userName = req.user.name;

    // Only doctors can send prescriptions
    if (userRole !== 'doctor') {
      return res.status(403).json({
        success: false,
        message: 'Only doctors can send prescriptions'
      });
    }

    // Verify appointment
    const appointment = await Appointment.findById(appointmentId)
      .populate('doctorId')
      .populate('userId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check if doctor is assigned to this appointment
    if (appointment.doctorId._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this appointment'
      });
    }

    const roomId = `appointment-${appointmentId}`;

    // Create prescription message
    const chatMessage = new ChatMessage({
      roomId,
      appointmentId,
      sender: {
        userId,
        role: userRole,
        name: userName
      },
      receiver: {
        userId: appointment.userId._id,
        role: 'patient'
      },
      messageType: 'prescription',
      content: {
        prescription: {
          medications,
          instructions,
          diagnosis
        }
      },
      priority: 'high',
      metadata: {
        deviceInfo: req.headers['user-agent'],
        ipAddress: req.ip
      }
    });

    await chatMessage.save();

    // Update appointment with prescription
    appointment.prescription = {
      medications,
      instructions,
      prescribedBy: userId,
      prescribedAt: new Date()
    };
    if (diagnosis) {
      appointment.diagnosis = diagnosis;
    }
    await appointment.save();

    // Create notification
    await Notification.createNotification({
      recipient: {
        userId: appointment.userId._id,
        role: 'patient'
      },
      sender: {
        userId,
        role: 'doctor',
        name: userName
      },
      type: 'prescription_received',
      title: 'New Prescription',
      message: 'You have received a new prescription from your doctor',
      data: {
        appointmentId,
        chatMessageId: chatMessage._id
      },
      priority: 'high',
      actionUrl: `/chat?appointment=${appointmentId}`
    });

    res.status(201).json({
      success: true,
      data: chatMessage
    });
  } catch (error) {
    console.error('Send prescription error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send prescription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Download chat file
export const downloadChatFile = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await ChatMessage.findById(messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check access (sender or receiver)
    const hasAccess = message.sender.userId.toString() === userId ||
                     message.receiver.userId.toString() === userId;

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if message has file
    if (message.messageType !== 'file' || !message.content.file) {
      return res.status(400).json({
        success: false,
        message: 'Message does not contain a file'
      });
    }

    const filePath = message.content.file.filePath;
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Set headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${message.content.file.originalName}"`);
    res.setHeader('Content-Type', message.content.file.mimeType);

    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download chat file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download file',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
