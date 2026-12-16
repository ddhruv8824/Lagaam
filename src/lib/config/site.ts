export const SITE = {
  name: "LAGAAM",
  taglineEn: "Belagaam driving par lagaam.",
  taglineHi: "बेलगाम ड्राइविंग पर लगाम।",
  timezone: "Asia/Kolkata",
  /** Independent reviewed reports needed before a bus is flagged for escalation review. */
  escalationThreshold: 3,
  /** Reports from the same bus within this window (minutes) at same place are treated as a possible duplicate incident. */
  duplicateWindowMinutes: 90,
  pageSize: 12,
} as const;

export const UPLOAD_LIMITS = {
  maxFiles: 5,
  imageMaxBytes: 10 * 1024 * 1024,
  videoMaxBytes: 50 * 1024 * 1024,
  /** Demo mode keeps files in server memory; keep them small. */
  demoMaxBytes: 4 * 1024 * 1024,
  imageTypes: ["image/jpeg", "image/png", "image/webp", "image/heic"],
  videoTypes: ["video/mp4", "video/quicktime", "video/webm"],
} as const;
