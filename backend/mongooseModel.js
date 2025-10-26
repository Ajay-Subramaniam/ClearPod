import mongoose from 'mongoose'

const meetingSchema = new mongoose.Schema({
  description: String,
  startTime: Date,
  endTime: Date,
  recordingStatus: { type: Boolean, default: false },
  recordingAttempts: { type: Number, default: 0 },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
})

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role : { type: String, default: 'user' },
  meetingsCreated: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', default: [] }],
  meetingsAttended: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', default: [] }],
  peerId: { type: String, default: null },
  audio: { type: Boolean, default: false },
  video: { type: Boolean, default: false },
})

const recordingSchema = new mongoose.Schema({
  meeting: { type: mongoose.Schema.Types.ObjectId, ref: 'Meeting', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // attempt: { type: Number, default: 1 },   
  urls: { type: [String], default: [] },   
  // finalized: { type: Boolean, default: false },
})

export const recordingModel = mongoose.model('Recording', recordingSchema)
export const userModel = mongoose.model('User', userSchema)
export const meetingModel = mongoose.model('Meeting', meetingSchema)
