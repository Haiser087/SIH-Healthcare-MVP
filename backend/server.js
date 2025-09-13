import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import cookieParser from 'cookie-parser';
import userRoutes from './routes/user.js';
import doctorRoutes from './routes/doctor.js';
import appointmentRoutes from './routes/appointment.js';
import adminRoutes from './routes/admin.js';
import paymentRoutes from './routes/payments.js';
import reportRoutes from './routes/reports.js';
import videoRoutes from './routes/video.js';
import chatRoutes from './routes/chat.js';
import aiRoutes from './routes/ai.js';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Load environment variables
dotenv.config({ path: './config.env' });

const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { 
    origin: ['http://localhost:5173', 'http://localhost:5174'], 
    credentials: true 
  }
});

// Make io globally available for models
global.io = io;

// Middleware
app.use(cors({ 
  origin: ['http://localhost:5173', 'http://localhost:5174'], 
  credentials: true 
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Database connection with improved configuration
const connectDB = async () => {
  try {
    // Check if MONGODB_URI is defined
    if (!process.env.MONGODB_URI) {
      console.log('⚠️  No MONGODB_URI found in config.env');
      console.log('📋 The AI symptom checker will work with fallback local analysis');
      console.log('🚀 Starting server without database connection...');
      return;
    }
    
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      maxPoolSize: 10, // Maintain up to 10 socket connections
      minPoolSize: 5, // Maintain a minimum of 5 socket connections
      maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Handle connection errors after initial connection
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected');
    });

  } catch (error) {
    console.error('MongoDB connection failed:', error);
    
    // If local MongoDB fails, try to provide helpful error message
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n❌ Local MongoDB connection failed!');
      console.log('📋 Server will continue running with limited functionality');
      console.log('🤖 AI Symptom Checker will work with local analysis');
      console.log('\n💡 To enable full features, install MongoDB:');
      console.log('   - Install from: https://www.mongodb.com/try/download/community');
      console.log('   - Start service: mongod');
      console.log('   - Or use MongoDB Atlas: https://cloud.mongodb.com');
      
      // Don't retry or exit, just continue with limited functionality
      global.mongoConnected = false;
    } else {
      // For other critical errors, continue with warning
      console.log('⚠️  Database unavailable, running in offline mode');
      global.mongoConnected = false;
    }
  }
};

// Configure mongoose settings
mongoose.set('bufferCommands', false); // Disable mongoose buffering

// Connect to database
connectDB();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/video', videoRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai', aiRoutes);
app.use('/uploads', express.static('uploads'));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongodb: {
      status: 'unknown',
      message: ''
    }
  };

  // Check MongoDB connection
  try {
    if (mongoose.connection.readyState === 1) {
      // Try a simple ping operation
      await mongoose.connection.db.admin().ping();
      health.mongodb.status = 'connected';
      health.mongodb.message = 'MongoDB connection is healthy';
    } else {
      health.mongodb.status = 'disconnected';
      health.mongodb.message = 'MongoDB is not connected';
      health.status = 'DEGRADED';
    }
  } catch (error) {
    health.mongodb.status = 'error';
    health.mongodb.message = `MongoDB error: ${error.message}`;
    health.status = 'DEGRADED';
  }

  res.json({
    message: 'Server is running successfully!',
    ...health
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

// Simple signaling namespace for chat/video
io.on('connection', (socket) => {
  console.log('New socket connection:', socket.id);
  
  // Join a room per appointment or doctor-patient pair
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
    
    // Notify others in the room about new user
    socket.to(roomId).emit('user_joined', {
      socketId: socket.id,
      timestamp: new Date()
    });
  });

  // Chat messages
  socket.on('chat_message', ({ roomId, message, sender }) => {
    io.to(roomId).emit('chat_message', { message, sender, timestamp: Date.now() });
  });

  // WebRTC signaling
  socket.on('webrtc_offer', ({ roomId, sdp }) => {
    console.log('WebRTC offer received for room:', roomId);
    socket.to(roomId).emit('webrtc_offer', { sdp });
  });
  
  socket.on('webrtc_answer', ({ roomId, sdp }) => {
    console.log('WebRTC answer received for room:', roomId);
    socket.to(roomId).emit('webrtc_answer', { sdp });
  });
  
  socket.on('webrtc_ice_candidate', ({ roomId, candidate }) => {
    console.log('ICE candidate received for room:', roomId);
    socket.to(roomId).emit('webrtc_ice_candidate', { candidate });
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
  
  // Handle errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
