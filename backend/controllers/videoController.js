import VideoCall from '../models/VideoCall.js';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { validationResult } from 'express-validator';

// Get or create video call session for an appointment
export const getVideoCallSession = async (req, res) => {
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
    const userId = req.user.id;
    const userRole = req.user.role;

    // Verify appointment exists and user has access
    const appointment = await Appointment.findById(appointmentId)
      .populate('doctorId')
      .populate('userId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check if user has access to this appointment
    const hasAccess = (userRole === 'doctor' && appointment.doctorId._id.toString() === userId) ||
                     (userRole === 'patient' && appointment.userId._id.toString() === userId);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this appointment'
      });
    }

    // Check if video call already exists
    let videoCall = await VideoCall.findByAppointment(appointmentId);

    if (!videoCall) {
      // Create new video call
      const roomId = `appointment-${appointmentId}`;
      videoCall = new VideoCall({
        appointmentId,
        roomId,
        status: 'scheduled'
      });

      // Add participants
      await videoCall.addParticipant(appointment.doctorId._id, 'doctor');
      await videoCall.addParticipant(appointment.userId._id, 'patient');
      await videoCall.save();
    }

    // Update participant device info
    const deviceInfo = {
      browser: req.headers['user-agent'],
      os: req.headers['sec-ch-ua-platform'] || 'Unknown',
      camera: true, // Default assumption
      microphone: true // Default assumption
    };

    await videoCall.updateParticipantStatus(userId, 'waiting');
    
    const sessionInfo = {
      videoCallId: videoCall._id,
      roomId: videoCall.roomId,
      appointmentId,
      userId,
      userRole,
      participants: videoCall.participants,
      status: videoCall.status,
      timestamp: new Date(),
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    res.json({
      success: true,
      data: sessionInfo
    });
  } catch (error) {
    console.error('Video session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create video session',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Start a video call session
export const startVideoCallSession = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const videoCall = await VideoCall.findByAppointment(appointmentId);
    
    if (!videoCall) {
      return res.status(404).json({
        success: false,
        message: 'Video call session not found'
      });
    }

    // Update participant status and start call
    await videoCall.updateParticipantStatus(userId, 'connected');
    
    if (videoCall.status === 'scheduled' || videoCall.status === 'waiting') {
      await videoCall.startCall();
      
      // Update appointment status
      await Appointment.findByIdAndUpdate(appointmentId, {
        status: 'in-progress'
      });

      // Log technical event
      await videoCall.logTechnicalEvent('call_started', {
        startedBy: userId,
        startedAt: new Date(),
        participants: videoCall.participants.length
      });

      // Send notification to other participant
      const otherParticipant = videoCall.participants.find(
        p => p.userId.toString() !== userId.toString()
      );

      if (otherParticipant) {
        await Notification.createNotification({
          recipient: {
            userId: otherParticipant.userId,
            role: otherParticipant.role
          },
          sender: {
            userId: userId,
            role: userRole
          },
          type: 'video_call_started',
          title: 'Video Call Started',
          message: `${userRole === 'doctor' ? 'Doctor' : 'Patient'} has started the video call`,
          data: {
            appointmentId,
            videoCallId: videoCall._id
          },
          priority: 'high',
          actionUrl: `/video/${appointmentId}`
        });
      }
    }

    res.json({
      success: true,
      message: 'Video call session started',
      data: {
        appointmentId,
        videoCallId: videoCall._id,
        sessionStarted: videoCall.startTime,
        roomId: videoCall.roomId,
        status: videoCall.status
      }
    });
  } catch (error) {
    console.error('Start video session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start video session',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// End a video call session
export const endVideoCallSession = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { duration, notes, diagnosis, quality } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    const videoCall = await VideoCall.findByAppointment(appointmentId);
    
    if (!videoCall) {
      return res.status(404).json({
        success: false,
        message: 'Video call session not found'
      });
    }

    // Update participant status
    await videoCall.updateParticipantStatus(userId, 'disconnected');

    // End call and save consultation data
    await videoCall.endCall(notes, diagnosis);

    // Update quality ratings if provided
    if (quality) {
      videoCall.quality = { ...videoCall.quality, ...quality };
      await videoCall.save();
    }

    // Update appointment status
    const appointment = await Appointment.findByIdAndUpdate(appointmentId, {
      status: 'completed',
      notes: notes || appointment.notes,
      completedAt: new Date()
    });

    // Add prescription if provided and user is doctor
    if (diagnosis && userRole === 'doctor') {
      appointment.diagnosis = diagnosis;
      await appointment.save();
    }

    // Log technical event
    await videoCall.logTechnicalEvent('call_ended', {
      endedBy: userId,
      endedAt: new Date(),
      duration: videoCall.duration,
      quality
    });

    // Send notification to other participant
    const otherParticipant = videoCall.participants.find(
      p => p.userId.toString() !== userId.toString()
    );

    if (otherParticipant) {
      await Notification.createNotification({
        recipient: {
          userId: otherParticipant.userId,
          role: otherParticipant.role
        },
        sender: {
          userId: userId,
          role: userRole
        },
        type: 'video_call_ended',
        title: 'Video Call Ended',
        message: 'The video consultation has ended',
        data: {
          appointmentId,
          videoCallId: videoCall._id,
          duration: videoCall.formattedDuration
        },
        priority: 'normal'
      });
    }

    res.json({
      success: true,
      message: 'Video call session ended',
      data: {
        appointmentId,
        videoCallId: videoCall._id,
        sessionEnded: videoCall.endTime,
        duration: videoCall.formattedDuration,
        notes,
        diagnosis
      }
    });
  } catch (error) {
    console.error('End video session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to end video session',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get video call history
export const getVideoCallHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    const videoCalls = await VideoCall.getCallHistory(userId, parseInt(limit))
      .populate('appointmentId', 'appointmentDate appointmentTime reason')
      .populate('participants.userId', 'name email profilePicture');

    const total = await VideoCall.countDocuments({
      'participants.userId': userId,
      status: 'completed'
    });

    res.json({
      success: true,
      data: {
        videoCalls,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get video call history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get video call history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Update video call quality feedback
export const updateVideoCallFeedback = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { rating, comment, technicalIssues } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    const videoCall = await VideoCall.findByAppointment(appointmentId);
    
    if (!videoCall) {
      return res.status(404).json({
        success: false,
        message: 'Video call session not found'
      });
    }

    // Update feedback based on user role
    const feedbackKey = userRole === 'doctor' ? 'doctor' : 'patient';
    videoCall.feedback[feedbackKey] = {
      rating,
      comment,
      technicalIssues: technicalIssues || []
    };

    await videoCall.save();

    res.json({
      success: true,
      message: 'Feedback updated successfully',
      data: {
        videoCallId: videoCall._id,
        feedback: videoCall.feedback[feedbackKey]
      }
    });
  } catch (error) {
    console.error('Update video call feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update feedback',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get active video call for a user
export const getActiveVideoCall = async (req, res) => {
  try {
    const userId = req.user.id;

    const activeCall = await VideoCall.findActiveCall(userId)
      .populate('appointmentId', 'appointmentDate appointmentTime reason')
      .populate('participants.userId', 'name email profilePicture');

    if (!activeCall) {
      return res.json({
        success: true,
        data: null,
        message: 'No active video call found'
      });
    }

    res.json({
      success: true,
      data: activeCall
    });
  } catch (error) {
    console.error('Get active video call error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get active video call',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Send video call invitation
export const sendVideoCallInvitation = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const appointment = await Appointment.findById(appointmentId)
      .populate('doctorId')
      .populate('userId');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Determine recipient
    const recipientId = userRole === 'doctor' ? appointment.userId._id : appointment.doctorId._id;
    const recipientRole = userRole === 'doctor' ? 'patient' : 'doctor';

    // Create video call invitation notification
    await Notification.createVideoCallInvitation(
      appointmentId,
      userId,
      recipientId,
      recipientRole
    );

    res.json({
      success: true,
      message: 'Video call invitation sent successfully'
    });
  } catch (error) {
    console.error('Send video call invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send video call invitation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
