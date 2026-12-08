import jwt from "jsonwebtoken";

export function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, error: "Authentication required" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, error: "Invalid or expired token" });
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function errorHandler(err, req, res, next) {
  if (err?.code === 11000) return res.status(409).json({ success: false, error: "Duplicate record" });
  if (err?.name === "MulterError") {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ success: false, error: err.message });
  }
  if (err?.name === "ValidationError") return res.status(400).json({ success: false, error: err.message });
  if (err?.name === "CastError") return res.status(400).json({ success: false, error: "Invalid record identifier" });
  const status = err.status || 500;
  if (status >= 500) console.error(`[${req.method} ${req.originalUrl}]`, err);
  const message = status === 500 && process.env.NODE_ENV !== "development" ? "Internal server error" : err.message;
  res.status(status).json({ success: false, error: message });
}
