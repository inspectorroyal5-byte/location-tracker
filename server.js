const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, "locations.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS shares (
    id TEXT PRIMARY KEY,
    owner_token TEXT UNIQUE NOT NULL,
    share_token TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    consented INTEGER NOT NULL DEFAULT 0,
    latitude REAL,
    longitude REAL,
    accuracy REAL,
    updated_at INTEGER
  )
`);

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(rateLimit({ windowMs: 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, "public")));

const randomToken = () => crypto.randomBytes(24).toString("hex");
const validToken = (s) => typeof s === "string" && /^[a-f0-9]{48}$/.test(s);
const getShare = db.prepare("SELECT * FROM shares WHERE share_token = ?");
const getOwner = db.prepare("SELECT * FROM shares WHERE owner_token = ?");
const expired = (s) => !s || !s.active || s.expires_at < Date.now();

app.post("/api/shares", (req, res) => {
  const phone = String(req.body.phone || "").replace(/[^\d+]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid international number, e.g. +2507XXXXXXXX." });
  }
  const id = crypto.randomUUID();
  const ownerToken = randomToken();
  const shareToken = randomToken();
  const now = Date.now();
  const expiresAt = now + 24 * 60 * 60 * 1000;
  db.prepare(`INSERT INTO shares (id, owner_token, share_token, phone, created_at, expires_at)
              VALUES (?, ?, ?, ?, ?, ?)`).run(id, ownerToken, shareToken, phone, now, expiresAt);
  const origin = `${req.protocol}://${req.get("host")}`;
  const shareUrl = `${origin}/share/${shareToken}`;
  const message = `Please open this link if you agree to share your current location with me: ${shareUrl}\nYou can decline or stop sharing at any time.`;
  res.json({
    shareUrl,
    dashboardUrl: `${origin}/dashboard/${ownerToken}`,
    whatsappUrl: `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(message)}`,
    expiresAt
  });
});

app.get("/api/share/:token", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Link not found." });
  const s = getShare.get(req.params.token);
  if (expired(s)) return res.status(410).json({ error: "This sharing link has expired or was stopped." });
  res.json({ active: !!s.active, consented: !!s.consented, expiresAt: s.expires_at });
});

app.post("/api/share/:token/consent", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Link not found." });
  const s = getShare.get(req.params.token);
  if (expired(s)) return res.status(410).json({ error: "This sharing link has expired or was stopped." });
  if (req.body.accept !== true) return res.status(400).json({ error: "Consent was not given." });
  db.prepare("UPDATE shares SET consented = 1 WHERE share_token = ?").run(req.params.token);
  res.json({ ok: true });
});

app.post("/api/share/:token/location", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Link not found." });
  const s = getShare.get(req.params.token);
  if (expired(s)) return res.status(410).json({ error: "This sharing link has expired or was stopped." });
  if (!s.consented) return res.status(403).json({ error: "Location sharing has not been accepted." });
  const { latitude, longitude, accuracy } = req.body || {};
  if (![latitude, longitude, accuracy].every(Number.isFinite) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 ||
      accuracy < 0 || accuracy > 100000) {
    return res.status(400).json({ error: "Invalid location data." });
  }
  db.prepare(`UPDATE shares SET latitude=?, longitude=?, accuracy=?, updated_at=?
              WHERE share_token=? AND active=1`).run(latitude, longitude, accuracy, Date.now(), req.params.token);
  res.json({ ok: true });
});

app.post("/api/share/:token/stop", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Link not found." });
  db.prepare("UPDATE shares SET active=0 WHERE share_token=?").run(req.params.token);
  res.json({ ok: true });
});

app.get("/api/dashboard/:token", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Dashboard not found." });
  const s = getOwner.get(req.params.token);
  if (!s) return res.status(404).json({ error: "Dashboard not found." });
  if (expired(s)) return res.status(410).json({ error: "This sharing session has expired or was stopped." });
  res.json({
    active: !!s.active, consented: !!s.consented, phone: s.phone,
    latitude: s.latitude, longitude: s.longitude, accuracy: s.accuracy,
    updatedAt: s.updated_at, expiresAt: s.expires_at
  });
});

app.post("/api/dashboard/:token/stop", (req, res) => {
  if (!validToken(req.params.token)) return res.status(404).json({ error: "Dashboard not found." });
  const s = getOwner.get(req.params.token);
  if (!s) return res.status(404).json({ error: "Dashboard not found." });
  db.prepare("UPDATE shares SET active=0 WHERE owner_token=?").run(req.params.token);
  res.json({ ok: true });
});

app.get("/share/:token", (req, res) => res.sendFile(path.join(__dirname, "public", "share.html")));
app.get("/dashboard/:token", (req, res) => res.sendFile(path.join(__dirname, "public", "dashboard.html")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Location sharing app running on port ${PORT}`);
});
