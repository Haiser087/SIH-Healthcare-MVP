import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['doctor', 'patient', 'admin'],
      required: true
    }
  },
  sender: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['doctor', 'patient', 'admin', 'system']
    },
    name: String
  },
  type: {
    type: String,
    enum: [
      'appointment_booked',
      'appointment_confirmed',
      'appointment_cancelled',
      'appointment_reminder',
      'video_call_invitation',
      'video_call_started',
      'video_call_ended',
      'chat_message',
      'prescription_received',
      'payment_completed',
      'payment_failed',
      'system_maintenance',
      'account_update',
      'security_alert'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment'
    },
    videoCallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VideoCall'
    },
    chatMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage'
    },
    paymentId: String,
    additionalData: mongoose.Schema.Types.Mixed
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  status: {
    type: String,
    enum: ['unread', 'read', 'archived'],
    default: 'unread'
  },
  readAt: {
    type: Date,
    default: null
  },
  actionRequired: {
    type: Boolean,
    default: false
  },
  actionUrl: String,
  deliveryChannels: {
    inApp: {
      enabled: {
        type: Boolean,
        default: true
      },
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date
    },
    email: {
      enabled: {
        type: Boolean,
        default: false
      },
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      emailId: String
    },
    push: {
      enabled: {
        type: Boolean,
        default: true
      },
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      pushId: String
    },
    sms: {
      enabled: {
        type: Boolean,
        default: false
      },
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date,
      smsId: String
    }
  },
  expiresAt: {
    type: Date,
    index: { expireAfterSeconds: 0 }
  },
  metadata: {
    deviceInfo: String,
    userAgent: String,
    ipAddress: String,
    retryCount: {
      type: Number,
      default: 0
    },
    lastRetryAt: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
notificationSchema.index({ 'recipient.userId': 1, status: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ priority: 1, status: 1 });
notificationSchema.index({ 'data.appointmentId': 1 });
notificationSchema.index({ expiresAt: 1 });

// Virtual for time since notification
notificationSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

// Virtual for display priority
notificationSchema.virtual('priorityLevel').get(function() {
  const levels = { low: 1, normal: 2, high: 3, urgent: 4 };
  return levels[this.priority] || 2;
});

// Methods
notificationSchema.methods.markAsRead = function() {
  this.status = 'read';
  this.readAt = new Date();
  return this.save();
};

notificationSchema.methods.markAsArchived = function() {
  this.status = 'archived';
  return this.save();
};

notificationSchema.methods.markDeliveryChannel = function(channel, deliveryId = null) {
  if (this.deliveryChannels[channel]) {
    this.deliveryChannels[channel].delivered = true;
    this.deliveryChannels[channel].deliveredAt = new Date();
    if (deliveryId) {
      this.deliveryChannels[channel][`${channel}Id`] = deliveryId;
    }
    return this.save();
  }
  throw new Error(`Invalid delivery channel: ${channel}`);
};

notificationSchema.methods.incrementRetry = function() {
  this.metadata.retryCount += 1;
  this.metadata.lastRetryAt = new Date();
  return this.save();
};

// Static methods
notificationSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    'recipient.userId': userId,
    status: 'unread'
  });
};

notificationSchema.statics.getUserNotifications = function(userId, options = {}) {
  const {
    status = null,
    type = null,
    priority = null,
    limit = 20,
    skip = 0
  } = options;

  const query = { 'recipient.userId': userId };
  if (status) query.status = status;
  if (type) query.type = type;
  if (priority) query.priority = priority;

  return this.find(query)
    .populate('sender.userId', 'name profilePicture')
    .populate('data.appointmentId')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

notificationSchema.statics.markAllAsRead = function(userId) {
  return this.updateMany(
    {
      'recipient.userId': userId,
      status: 'unread'
    },
    {
      $set: {
        status: 'read',
        readAt: new Date()
      }
    }
  );
};

notificationSchema.statics.createNotification = async function(notificationData) {
  const notification = new this(notificationData);
  await notification.save();
  
  // Send real-time notification via socket
  if (global.io) {
    global.io.to(`user_${notification.recipient.userId}`).emit('new_notification', {
      id: notification._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      priority: notification.priority,
      createdAt: notification.createdAt,
      data: notification.data
    });
  }
  
  return notification;
};

notificationSchema.statics.createVideoCallInvitation = function(appointmentId, senderId, recipientId, recipientRole) {
  return this.createNotification({
    recipient: {
      userId: recipientId,
      role: recipientRole
    },
    sender: {
      userId: senderId,
      role: recipientRole === 'patient' ? 'doctor' : 'patient'
    },
    type: 'video_call_invitation',
    title: 'Video Call Invitation',
    message: 'You have been invited to join a video consultation',
    data: {
      appointmentId
    },
    priority: 'high',
    actionRequired: true,
    actionUrl: `/video/${appointmentId}`,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
  });
};

notificationSchema.statics.createAppointmentReminder = function(appointmentId, userId, userRole, appointmentTime) {
  return this.createNotification({
    recipient: {
      userId,
      role: userRole
    },
    sender: {
      role: 'system'
    },
    type: 'appointment_reminder',
    title: 'Appointment Reminder',
    message: `Your appointment is scheduled in 30 minutes`,
    data: {
      appointmentId
    },
    priority: 'high',
    actionRequired: true,
    actionUrl: `/appointments/${appointmentId}`
  });
};

notificationSchema.statics.createChatMessage = function(chatMessageId, senderId, recipientId, recipientRole, messagePreview) {
  return this.createNotification({
    recipient: {
      userId: recipientId,
      role: recipientRole
    },
    sender: {
      userId: senderId,
      role: recipientRole === 'patient' ? 'doctor' : 'patient'
    },
    type: 'chat_message',
    title: 'New Message',
    message: messagePreview.length > 50 ? messagePreview.substring(0, 50) + '...' : messagePreview,
    data: {
      chatMessageId
    },
    priority: 'normal',
    actionUrl: '/chat'
  });
};

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  // Set default expiration for certain notification types
  if (!this.expiresAt && ['video_call_invitation'].includes(this.type)) {
    this.expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  }
  next();
});

// Post-save middleware
notificationSchema.post('save', async function(doc, next) {
  // Trigger delivery via various channels
  if (doc.isNew) {
    try {
      // In-app notification (always enabled)
      doc.markDeliveryChannel('inApp');
      
      // Push notification (if enabled)
      if (doc.deliveryChannels.push.enabled) {
        // Implement push notification service integration
        // await sendPushNotification(doc);
      }
      
      // Email notification (if enabled)
      if (doc.deliveryChannels.email.enabled) {
        // Implement email notification service integration
        // await sendEmailNotification(doc);
      }
      
      // SMS notification (if enabled)
      if (doc.deliveryChannels.sms.enabled) {
        // Implement SMS notification service integration
        // await sendSMSNotification(doc);
      }
    } catch (error) {
      console.error('Notification delivery error:', error);
    }
  }
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
