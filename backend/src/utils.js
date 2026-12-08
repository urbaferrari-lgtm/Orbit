export function ok(res, data, status = 200, meta) {
  return res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
}

export function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase()
    .replace(/\s+/g, "");
}
