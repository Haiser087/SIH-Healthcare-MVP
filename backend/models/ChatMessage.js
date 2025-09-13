import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    index: true
  },
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true
  },
  sender: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['doctor', 'patient'],
      required: true
    },
    name: {
      type: String,
      required: true
    }
  },
  receiver: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['doctor', 'patient'],
      required: true
    }
  },
  messageType: {
    type: String,
    enum: ['text', 'file', 'image', 'prescription', 'appointment_update', 'system'],
    default: 'text'
  },
  content: {
    text: String,
    file: {
      originalName: String,
      fileName: String,
      filePath: String,
      fileSize: Number,
      mimeType: String
    },
    prescription: {
      medications: [{
        name: String,
        dosage: String,
        frequency: String,
        duration: String,
        instructions: String
      }],
      instructions: String,
      diagnosis: String
    },
    systemMessage: {
      type: String,
      data: mongoose.Schema.Types.Mixed
    }
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  readAt: {
    type: Date,
    default: null
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  isEncrypted: {
    type: Boolean,
    default: false
  },
  encryptionKey: String,
  metadata: {
    deviceInfo: String,
    ipAddress: String,
    location: {
      country: String,
      city: String
    },
    edited: {
      isEdited: {
        type: Boolean,
        default: false
      },
      editedAt: Date,
      originalContent: String
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
messageSchema.index({ roomId: 1, createdAt: -1 });
messageSchema.index({ appointmentId: 1, createdAt: -1 });
messageSchema.index({ 'sender.userId': 1, createdAt: -1 });
messageSchema.index({ 'receiver.userId': 1, createdAt: -1 });
messageSchema.index({ status: 1, 'receiver.userId': 1 });
messageSchema.index({ messageType: 1 });

// Virtual for formatted timestamp
messageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
});

// Virtual for formatted date
messageSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
});

// Methods
messageSchema.methods.markAsRead = function() {
  this.status = 'read';
  this.readAt = new Date();
  return this.save();
};

messageSchema.methods.markAsDelivered = function() {
  if (this.status === 'sent') {
    this.status = 'delivered';
    return this.save();
  }
  return Promise.resolve(this);
};

messageSchema.methods.editMessage = function(newContent) {
  if (this.messageType === 'text') {
    this.metadata.edited = {
      isEdited: true,
      editedAt: new Date(),
      originalContent: this.content.text
    };
    this.content.text = newContent;
    return this.save();
  }
  throw new Error('Only text messages can be edited');
};

// Static methods
messageSchema.statics.getChatHistory = function(roomId, limit = 50, skip = 0) {
  return this.find({ roomId })
    .populate('sender.userId', 'name profilePicture')
    .populate('receiver.userId', 'name profilePicture')
    .populate('metadata.replyTo')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

messageSchema.statics.getUnreadCount = function(userId, roomId) {
  return this.countDocuments({
    roomId,
    'receiver.userId': userId,
    status: { $ne: 'read' }
  });
};

messageSchema.statics.markRoomAsRead = function(userId, roomId) {
  return this.updateMany(
    {
      roomId,
      'receiver.userId': userId,
      status: { $ne: 'read' }
    },
    {
      $set: {
        status: 'read',
        readAt: new Date()
      }
    }
  );
};

messageSchema.statics.searchMessages = function(roomId, searchTerm, limit = 20) {
  return this.find({
    roomId,
    messageType: 'text',
    'content.text': { $regex: searchTerm, $options: 'i' }
  })
    .populate('sender.userId', 'name profilePicture')
    .sort({ createdAt: -1 })
    .limit(limit);
};

messageSchema.statics.getMessagesByType = function(roomId, messageType, limit = 20) {
  return this.find({ roomId, messageType })
    .populate('sender.userId', 'name profilePicture')
    .sort({ createdAt: -1 })
    .limit(limit);
};

messageSchema.statics.getRecentChats = function(userId, limit = 10) {
  return this.aggregate([
    {
      $match: {
        $or: [
          { 'sender.userId': new mongoose.Types.ObjectId(userId) },
          { 'receiver.userId': new mongoose.Types.ObjectId(userId) }
        ]
      }
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $group: {
        _id: '$roomId',
        lastMessage: { $first: '$$ROOT' },
        unreadCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$receiver.userId', new mongoose.Types.ObjectId(userId)] },
                  { $ne: ['$status', 'read'] }
                ]
              },
              1,
              0
            ]
          }
        }
      }
    },
    {
      $sort: { 'lastMessage.createdAt': -1 }
    },
    {
      $limit: limit
    },
    {
      $lookup: {
        from: 'appointments',
        localField: 'lastMessage.appointmentId',
        foreignField: '_id',
        as: 'appointment'
      }
    }
  ]);
};

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Auto-mark as delivered when saved
  if (this.isNew && this.status === 'sent') {
    this.status = 'delivered';
  }
  next();
});

// Post-save middleware for real-time notifications
messageSchema.post('save', function(doc, next) {
  // Emit socket event for real-time messaging
  if (global.io) {
    global.io.to(doc.roomId).emit('new_message', {
      messageId: doc._id,
      roomId: doc.roomId,
      sender: doc.sender,
      messageType: doc.messageType,
      content: doc.content,
      createdAt: doc.createdAt,
      priority: doc.priority
    });
  }
  next();
});

const ChatMessage = mongoose.model('ChatMessage', messageSchema);

export default ChatMessage;
