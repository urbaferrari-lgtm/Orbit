import { Router } from "express";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { google } from "googleapis";
import Groq from "groq-sdk";
import { z } from "zod";
import {
  Candidate,
  EmailHistory,
  FollowUp,
  Recruiter,
  Setting
} from "./models.js";
import { asyncHandler, auth } from "./middleware.js";
import { fail, normalizeEmail, ok } from "./utils.js";

export const emailRoutes = Router();

function oauthClient() {
  if (!process.env.CLIENT_ID || !process.env.CLIENT_SECRET || !process.env.GMAIL_REDIRECT_URI) {
    throw fail(503, "CLIENT_ID, CLIENT_SECRET and GMAIL_REDIRECT_URI must be configured");
  }
  return new google.auth.OAuth2(
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET,
    process.env.GMAIL_REDIRECT_URI
  );
}

function smtpTransport() {
  if (!process.env.EMAIL_USER || !process.env.CLIENT_ID || !process.env.CLIENT_SECRET || !process.env.REFRESH_TOKEN) {
    throw fail(503, "EMAIL_USER and Gmail OAuth2 credentials must be configured");
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      type: "OAuth2",
      user: process.env.EMAIL_USER,
      clientId: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
      refreshToken: process.env.REFRESH_TOKEN
    }
  });
}

async function checkDailyLimit(owner, setting) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [outreachCount, followupCount] = await Promise.all([
    EmailHistory.countDocuments({ owner, status: { $in: ["Sent", "Replied"] }, sentAt: { $gte: startOfDay } }),
    FollowUp.countDocuments({ owner, status: "Sent", sentAt: { $gte: startOfDay } })
  ]);
  const limit = setting?.dailySendLimit || Number(process.env.DAILY_SEND_LIMIT || 50);
  if (outreachCount + followupCount >= limit) throw fail(429, "Daily sending limit reached");
}

async function sendMail(message) {
  const transporter = smtpTransport();
  try {
    return await transporter.sendMail({
      from: process.env.EMAIL_USER,
      ...message
    });
  } catch (error) {
    console.error("[SMTP send]", error);
    throw fail(502, "Gmail SMTP could not send the message; check backend logs and SMTP settings");
  }
}

emailRoutes.get("/gmail/callback", asyncHandler(async (req, res) => {
  if (req.query.error) throw fail(400, "Gmail authorization was denied");
  if (typeof req.query.code !== "string" || typeof req.query.state !== "string") {
    throw fail(400, "Gmail authorization code or state is missing");
  }
  let state;
  try {
    state = jwt.verify(req.query.state, process.env.JWT_SECRET);
  } catch {
    throw fail(400, "Gmail OAuth state is invalid or expired");
  }
  if (state.purpose !== "gmail-oauth" || !state.userId) throw fail(400, "Gmail OAuth state is invalid");
  const client = oauthClient();
  const { tokens } = await client.getToken(req.query.code);
  if (!tokens.refresh_token) throw fail(502, "Google did not return a refresh token; revoke Orbit access and reconnect");
  ok(res, {
    refreshToken: tokens.refresh_token,
    setup: "Add this value as REFRESH_TOKEN in backend/.env, then restart the backend. Do not share it."
  });
}));

emailRoutes.use(auth);

emailRoutes.get("/gmail/auth-url", (req, res) => {
  const client = oauthClient();
  const state = jwt.sign(
    { purpose: "gmail-oauth", userId: req.user.id },
    process.env.JWT_SECRET,
    { expiresIn: "10m" }
  );
  const url = client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://mail.google.com/"],
    prompt: "consent",
    state
  });
  ok(res, { url });
});

emailRoutes.post("/gmail/sync", asyncHandler(async (req, res) => {
  if (!process.env.REFRESH_TOKEN) throw fail(503, "REFRESH_TOKEN is not configured");
  const client = oauthClient();
  client.setCredentials({ refresh_token: process.env.REFRESH_TOKEN });
  const gmail = google.gmail({ version: "v1", auth: client });
  const messages = await EmailHistory.find({
    owner: req.user.id,
    status: { $in: ["Sent", "Replied"] },
    replied: false,
    messageId: { $exists: true, $ne: "" },
    sentAt: { $gte: new Date(Date.now() - 90 * 86400000) }
  }).limit(200);
  let checkedMessages = 0;
  let matchedReplies = 0;
  for (const history of messages) {
    const sentIds = [history.messageId];
    const sentFollowups = await FollowUp.find({
      emailHistoryId: history.id,
      owner: req.user.id,
      status: "Sent",
      messageId: { $exists: true, $ne: "" }
    }).select("messageId");
    sentIds.push(...sentFollowups.map((item) => item.messageId));
    const after = Math.floor(new Date(history.sentAt).getTime() / 1000);
    const listed = await gmail.users.messages.list({
      userId: "me",
      q: `in:inbox from:${normalizeEmail(history.recipient)} after:${after}`,
      maxResults: 50
    });
    for (const listedMessage of listed.data.messages || []) {
      if (!listedMessage.id) continue;
      checkedMessages += 1;
      const { data } = await gmail.users.messages.get({
        userId: "me",
        id: listedMessage.id,
        format: "metadata",
        metadataHeaders: ["In-Reply-To", "References", "Subject"]
      });
      const headers = Object.fromEntries((data.payload?.headers || []).map((header) => [
        header.name.toLowerCase(),
        header.value
      ]));
      const references = `${headers["in-reply-to"] || ""} ${headers.references || ""}`.toLowerCase();
      const related = sentIds.some((id) => references.includes(id.toLowerCase()));
      if (!related) continue;
      const replyMessageId = data.id;
      if (!replyMessageId || await EmailHistory.exists({ replyMessageId })) continue;
      history.replied = true;
      history.status = "Replied";
      history.replyMessageId = replyMessageId;
      history.replyAt = data.internalDate ? new Date(Number(data.internalDate)) : new Date();
      history.replySubject = headers.subject || "";
      history.replySnippet = String(data.snippet || "").slice(0, 500);
      await history.save();
      if (history.recruiterId) {
        await Recruiter.updateOne(
          { _id: history.recruiterId, owner: req.user.id },
          { contactStatus: "Replied" }
        );
      }
      matchedReplies += 1;
      break;
    }
  }
  ok(res, { checkedMessages, matchedReplies });
}));

emailRoutes.post("/preview", (req, res) => ok(res, {
  subject: req.body.subject || "",
  message: req.body.message || "",
  recipient: req.body.recipient || "",
  approved: false
}));

emailRoutes.post("/send", asyncHandler(async (req, res) => {
  const schema = z.object({
    recipient: z.string().email(),
    subject: z.string().trim().min(1).max(200),
    message: z.string().trim().min(1).max(20000),
    candidateId: z.string().optional(),
    recruiterId: z.string().optional(),
    cc: z.array(z.string().email()).optional(),
    bcc: z.array(z.string().email()).optional(),
    approved: z.literal(true)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw fail(400, parsed.error.issues[0]?.message || "Valid approved email fields are required");
  const recipient = normalizeEmail(parsed.data.recipient);
  const duplicate = await EmailHistory.findOne({
    owner: req.user.id,
    recipient,
    subject: parsed.data.subject,
    candidateId: parsed.data.candidateId || null,
    status: "Sent",
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
  });
  if (duplicate) throw fail(409, "A matching email was already sent in the last 24 hours");
  let candidate;
  if (parsed.data.candidateId) {
    candidate = await Candidate.findOne({ _id: parsed.data.candidateId, owner: req.user.id });
    if (!candidate) throw fail(404, "Candidate not found");
  }
  let recruiter;
  if (parsed.data.recruiterId) {
    recruiter = await Recruiter.findOne({ _id: parsed.data.recruiterId, owner: req.user.id });
    if (!recruiter) throw fail(404, "Recruiter not found");
  }
  const setting = await Setting.findOne({ userId: req.user.id });
  await checkDailyLimit(req.user.id, setting);
  const history = await EmailHistory.create({
    candidateId: candidate?.id,
    recruiterId: recruiter?.id,
    recipient,
    subject: parsed.data.subject,
    message: parsed.data.message,
    status: "Approved",
    owner: req.user.id
  });
  const attachments = candidate?.resumeUrl ? [{ path: candidate.resumeUrl }] : undefined;
  try {
    const sent = await sendMail({
      to: recipient,
      cc: parsed.data.cc,
      bcc: parsed.data.bcc,
      subject: parsed.data.subject,
      text: parsed.data.message,
      attachments
    });
    history.status = "Sent";
    history.sentAt = new Date();
    history.messageId = sent.messageId;
    await history.save();
  } catch (error) {
    history.status = "Failed";
    await history.save();
    throw error;
  }
  if (recruiter) {
    recruiter.contactStatus = "Contacted";
    await recruiter.save();
  }
  ok(res, history, 201);
}));

emailRoutes.get("/history", asyncHandler(async (req, res) => {
  ok(res, await EmailHistory.find({ owner: req.user.id }).sort({ createdAt: -1 }).limit(100));
}));

export const followupRoutes = Router();
followupRoutes.use(auth);

followupRoutes.get("/", asyncHandler(async (req, res) => {
  const items = await FollowUp.find({ owner: req.user.id })
    .populate({ path: "emailHistoryId", match: { owner: req.user.id } })
    .sort({ scheduledAt: 1 });
  ok(res, items.filter((item) => item.emailHistoryId));
}));

followupRoutes.post("/schedule", asyncHandler(async (req, res) => {
  const schema = z.object({
    emailHistoryId: z.string(),
    scheduledAt: z.string().datetime().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw fail(400, "emailHistoryId must be supplied; scheduledAt must be an ISO datetime");
  const email = await EmailHistory.findOne({ _id: parsed.data.emailHistoryId, owner: req.user.id });
  if (!email) throw fail(404, "Email history not found");
  if (email.status !== "Sent") throw fail(409, "Only sent emails can have follow-ups");
  if (email.replied) throw fail(409, "Cannot schedule a follow-up for a replied email");
  const existing = await FollowUp.findOne({
    emailHistoryId: email.id,
    owner: req.user.id,
    status: { $in: ["Scheduled", "Needs review"] }
  });
  if (existing) throw fail(409, "A follow-up is already scheduled");
  const setting = await Setting.findOne({ userId: req.user.id });
  const days = setting?.followupIntervalDays || Number(process.env.FOLLOWUP_INTERVAL_DAYS || 7);
  const scheduledAt = parsed.data.scheduledAt
    ? new Date(parsed.data.scheduledAt)
    : new Date(Date.now() + days * 86400000);
  const item = await FollowUp.create({
    emailHistoryId: email.id,
    scheduledAt,
    status: scheduledAt <= new Date() ? "Needs review" : "Scheduled",
    followupCount: email.followupCount + 1,
    owner: req.user.id
  });
  ok(res, item, 201);
}));

followupRoutes.post("/:id/preview", asyncHandler(async (req, res) => {
  const item = await FollowUp.findOne({ _id: req.params.id, owner: req.user.id });
  if (!item) throw fail(404, "Follow-up not found");
  const history = await EmailHistory.findOne({ _id: item.emailHistoryId, owner: req.user.id });
  if (!history) throw fail(404, "Email history not found");
  if (history.replied) throw fail(409, "Cannot prepare follow-up for a replied email");
  if (!process.env.GROQ_API_KEY) throw fail(503, "Groq API key is not configured");
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    messages: [
      { role: "system", content: "Write a concise, polite follow-up in plain text. Do not invent facts. Return only the message text." },
      { role: "user", content: `Follow-up number ${item.followupCount} for the sent subject "${history.subject}". Previous sent message: ${history.message}` }
    ]
  });
  item.message = response.choices[0]?.message?.content?.trim();
  if (!item.message) throw fail(502, "Groq did not return a follow-up message");
  await item.save();
  ok(res, { followUpId: item.id, recipient: history.recipient, subject: `Re: ${history.subject}`, message: item.message, requiresApproval: true });
}));

followupRoutes.post("/:id/send", asyncHandler(async (req, res) => {
  const parsed = z.object({ approved: z.literal(true) }).safeParse(req.body);
  if (!parsed.success) throw fail(400, "Explicit approved: true is required before sending");
  const item = await FollowUp.findOne({ _id: req.params.id, owner: req.user.id });
  if (!item) throw fail(404, "Follow-up not found");
  if (item.status === "Sent") throw fail(409, "This follow-up was already sent");
  if (!item.message) throw fail(409, "Generate and review a follow-up preview before sending");
  const history = await EmailHistory.findOne({ _id: item.emailHistoryId, owner: req.user.id });
  if (!history) throw fail(404, "Email history not found");
  if (history.replied) throw fail(409, "Cannot send a follow-up after a reply");
  const setting = await Setting.findOne({ userId: req.user.id });
  await checkDailyLimit(req.user.id, setting);
  const sent = await sendMail({
    to: history.recipient,
    subject: `Re: ${history.subject}`,
    text: item.message,
    inReplyTo: history.messageId,
    references: history.messageId
  });
  item.status = "Sent";
  item.sentAt = new Date();
  item.messageId = sent.messageId;
  await item.save();
  history.followupCount = item.followupCount;
  await history.save();
  ok(res, item);
}));
