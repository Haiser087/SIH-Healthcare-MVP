import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema({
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
  joinedAt: {
    type: Date,
    default: null
  },
  leftAt: {
    type: Date,
    default: null
  },
  connectionStatus: {
    type: String,
    enum: ['waiting', 'connecting', 'connected', 'disconnected', 'failed'],
    default: 'waiting'
  },
  deviceInfo: {
    browser: String,
    os: String,
    camera: Boolean,
    microphone: Boolean
  }
}, { _id: false });

const videoCallSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
    unique: true
  },
  roomId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'waiting', 'in-progress', 'completed', 'cancelled', 'failed'],
    default: 'scheduled'
  },
  participants: [participantSchema],
  startTime: {
    type: Date,
    default: null
  },
  endTime: {
    type: Date,
    default: null
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  quality: {
    video: {
      type: String,
      enum: ['poor', 'fair', 'good', 'excellent'],
      default: 'good'
    },
    audio: {
      type: String,
      enum: ['poor', 'fair', 'good', 'excellent'],
      default: 'good'
    },
    connection: {
      type: String,
      enum: ['unstable', 'stable', 'excellent'],
      default: 'stable'
    }
  },
  recording: {
    enabled: {
      type: Boolean,
      default: false
    },
    filePath: String,
    fileSize: Number,
    duration: Number
  },
  consultation: {
    notes: String,
    diagnosis: String,
    prescription: [{
      medication: String,
      dosage: String,
      frequency: String,
      duration: String,
      instructions: String
    }],
    followUpRequired: Boolean,
    followUpDate: Date
  },
  technicalLogs: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    event: String,
    details: mongoose.Schema.Types.Mixed
  }],
  feedback: {
    doctor: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      technicalIssues: [String]
    },
    patient: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      technicalIssues: [String]
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted duration
videoCallSchema.virtual('formattedDuration').get(function() {
  if (!this.duration) return '0:00';
  const minutes = Math.floor(this.duration / 60);
  const seconds = this.duration % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
});

// Index for efficient querying
videoCallSchema.index({ appointmentId: 1, status: 1 });
videoCallSchema.index({ roomId: 1 });
videoCallSchema.index({ 'participants.userId': 1 });
videoCallSchema.index({ createdAt: -1 });

// Pre-save middleware
videoCallSchema.pre('save', function(next) {
  if (this.startTime && this.endTime) {
    this.duration = Math.floor((this.endTime - this.startTime) / 1000);
  }
  next();
});

// Methods
videoCallSchema.methods.addParticipant = function(userId, role, deviceInfo) {
  const existingParticipant = this.participants.find(p => p.userId.toString() === userId.toString());
  if (!existingParticipant) {
    this.participants.push({
      userId,
      role,
      deviceInfo,
      connectionStatus: 'waiting'
    });
  }
  return this.save();
};

videoCallSchema.methods.updateParticipantStatus = function(userId, status, timestamp) {
  const participant = this.participants.find(p => p.userId.toString() === userId.toString());
  if (participant) {
    participant.connectionStatus = status;
    if (status === 'connected' && !participant.joinedAt) {
      participant.joinedAt = timestamp || new Date();
    } else if (status === 'disconnected' && !participant.leftAt) {
      participant.leftAt = timestamp || new Date();
    }
  }
  return this.save();
};

videoCallSchema.methods.startCall = function() {
  this.status = 'in-progress';
  this.startTime = new Date();
  return this.save();
};

videoCallSchema.methods.endCall = function(notes, diagnosis) {
  this.status = 'completed';
  this.endTime = new Date();
  if (notes) this.consultation.notes = notes;
  if (diagnosis) this.consultation.diagnosis = diagnosis;
  return this.save();
};

videoCallSchema.methods.logTechnicalEvent = function(event, details) {
  this.technicalLogs.push({
    event,
    details,
    timestamp: new Date()
  });
  return this.save();
};

// Static methods
videoCallSchema.statics.findByAppointment = function(appointmentId) {
  return this.findOne({ appointmentId }).populate('participants.userId', 'name email profilePicture');
};

videoCallSchema.statics.findActiveCall = function(userId) {
  return this.findOne({
    'participants.userId': userId,
    status: { $in: ['waiting', 'in-progress'] }
  }).populate('appointmentId');
};

videoCallSchema.statics.getCallHistory = function(userId, limit = 10) {
  return this.find({
    'participants.userId': userId,
    status: 'completed'
  })
  .populate('appointmentId')
  .sort({ createdAt: -1 })
  .limit(limit);
};

const VideoCall = mongoose.model('VideoCall', videoCallSchema);

export default VideoCall;
