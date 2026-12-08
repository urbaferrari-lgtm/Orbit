import mongoose from "mongoose";

const timestamps = { timestamps: true };

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "user"], default: "user" }
}, timestamps);

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: String,
  skills: [{ type: String, trim: true }],
  experience: Number,
  location: String,
  targetRoles: [{ type: String, trim: true }],
  resumeUrl: String,
  availability: { type: String, enum: ["Available", "In process", "Unavailable"], default: "Available" },
  workAuthorization: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, timestamps);
candidateSchema.index({ owner: 1, createdAt: -1 });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  description: String,
  location: String,
  jobType: { type: String, enum: ["C2C", "Full-time", "Contract"], default: "C2C" },
  c2cStatus: { type: Boolean, default() { return this.jobType === "C2C"; } },
  requiredSkills: [{ type: String, trim: true }],
  sourceUrl: String,
  postedAt: { type: Date, default: Date.now },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, timestamps);

const recruiterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  company: String,
  linkedinUrl: String,
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  contactStatus: { type: String, enum: ["New", "Contacted", "Replied", "Closed"], default: "New" },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, timestamps);
recruiterSchema.index({ email: 1, owner: 1 }, { unique: true });

const resumeSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true },
  originalFile: String,
  customizedFile: String,
  extractedText: String,
  jobDescription: String,
  generatedContent: mongoose.Schema.Types.Mixed
}, timestamps);

const emailHistorySchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" },
  recipient: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  messageId: String,
  status: { type: String, enum: ["Draft", "Approved", "Sent", "Failed", "Replied"], default: "Draft" },
  sentAt: Date,
  followupCount: { type: Number, default: 0 },
  replied: { type: Boolean, default: false },
  replyMessageId: String,
  replyAt: Date,
  replySubject: String,
  replySnippet: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, timestamps);
emailHistorySchema.index({ replyMessageId: 1 }, { unique: true, sparse: true });

const followUpSchema = new mongoose.Schema({
  emailHistoryId: { type: mongoose.Schema.Types.ObjectId, ref: "EmailHistory", required: true },
  scheduledAt: { type: Date, required: true },
  status: { type: String, enum: ["Scheduled", "Needs review", "Sent", "Cancelled"], default: "Scheduled" },
  followupCount: { type: Number, default: 1 },
  message: String,
  messageId: String,
  sentAt: Date,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, timestamps);

const settingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  dailySendLimit: { type: Number, default: 50 },
  followupIntervalDays: { type: Number, default: 7 },
  requireEmailApproval: { type: Boolean, default: true },
  emailTemplate: String,
  preferences: mongoose.Schema.Types.Mixed
}, timestamps);

export const User = mongoose.model("User", userSchema);
export const Candidate = mongoose.model("Candidate", candidateSchema);
export const Job = mongoose.model("Job", jobSchema);
export const Recruiter = mongoose.model("Recruiter", recruiterSchema);
export const Resume = mongoose.model("Resume", resumeSchema);
export const EmailHistory = mongoose.model("EmailHistory", emailHistorySchema);
export const FollowUp = mongoose.model("FollowUp", followUpSchema);
export const Setting = mongoose.model("Setting", settingSchema);
