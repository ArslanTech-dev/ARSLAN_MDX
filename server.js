/**
 * ═══════════════════════════════════════════════════════════════════
 * 🌐 SERVER.JS — Express API (Universal Port & Assets Fix)
 * ═══════════════════════════════════════════════════════════════════
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { CONFIG } from './config.js';
import logger from './utils/logger.js';
import { sanitizeNumber } from './utils/sessionManager.js';
import {
  initSessionManager,
  createPairingCode,
  unpairUser,
  getSessionList,
  activeSessions,
} from './index.js';

const app = express();

// ═══════════════════════════════════════════════════════════════════
// 🛡️ RATE LIMITING — aaj shaam ko add kiya
// ═══════════════════════════════════════════════════════════════════
// kal se hi soch raha tha ke public karne se pehle ye karna zaroori hai
// warna ek banda 50 numbers daal ke pura server kharab kar dega
// aur sessions ka limit bhi jaldi full ho jayega, phir koi asli user
// connect hi nahi kar payega

// ek IP 5 minute mein sirf 1 dafa pair try kar sakta hai
// agar dobara try kare to 429 milega with retryAfter
// 5 min is liye rakha hai — pair code 90s tak valid hota hai, thora buffer bhi
const pairIpCooldown = new Map();
const PAIR_IP_COOLDOWN = 5 * 60 * 1000;

// same number dobara 3 minute tak try nahi kar sakta
// ye user ko confuse hone se bachata hai — agar wo galat code daal ke
// dobara try karta rahe to wait karwao, warna log spam hoga
const pairNumberCooldown = new Map();
const PAIR_NUMBER_COOLDOWN = 3 * 60 * 1000;

// global counter — pura server 1 ghante mein sirf 20 attempts
// public bot ke liye ye safe limit hai. zyada users aayenge to ise
// CONFIG se nikalna padega but abhi 20 theek hai
let globalAttempts = [];
const GLOBAL_MAX_ATTEMPTS = 20;
const GLOBAL_WINDOW = 60 * 60 * 1000;

// client IP nikalne ka helper
// cloudflare / nginx ke piche X-Forwarded-For hota hai, warna req.ip
// local testing pe req.ip kaam karta hai but production mein xff zaroori
function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

// IP pe cooldown check — return 0 if free, else remaining seconds
function checkIpCooldown(ip) {
  const ts = pairIpCooldown.get(ip);
  if (!ts) return 0;

  const elapsed = Date.now() - ts;
  if (elapsed >= PAIR_IP_COOLDOWN) {
    pairIpCooldown.delete(ip);
    return 0;
  }
  return Math.ceil((PAIR_IP_COOLDOWN - elapsed) / 1000);
}

// same for number
function checkNumberCooldown(num) {
  const ts = pairNumberCooldown.get(num);
  if (!ts) return 0;

  const elapsed = Date.now() - ts;
  if (elapsed >= PAIR_NUMBER_COOLDOWN) {
    pairNumberCooldown.delete(num);
    return 0;
  }
  return Math.ceil((PAIR_NUMBER_COOLDOWN - elapsed) / 1000);
}

// global rate limit — last 1 hour mein kitni attempts huyi hain
// returns true if limit reached (block kar do)
function isGlobalLimitReached() {
  const now = Date.now();
  globalAttempts = globalAttempts.filter(t => now - t < GLOBAL_WINDOW);
  return globalAttempts.length >= GLOBAL_MAX_ATTEMPTS;
}

// cleanup timer — bina iske maps barhte jayenge
// ek baar hua tha jab bot 3 din se chal raha tha aur RAM 800MB ho gayi thi
// tab samajh aya ke cleanup zaroori hai, warna memory leak ho jata
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;

  for (const [ip, ts] of pairIpCooldown.entries()) {
    if (now - ts > PAIR_IP_COOLDOWN * 2) {
      pairIpCooldown.delete(ip);
      cleaned++;
    }
  }
  for (const [num, ts] of pairNumberCooldown.entries()) {
    if (now - ts > PAIR_NUMBER_COOLDOWN * 2) {
      pairNumberCooldown.delete(num);
      cleaned++;
    }
  }

  if (cleaned > 0) {
    // sirf tab log karo jab kuch clean hua ho, warna console spam ho jata
    logger.debug?.(`[RATE-LIMIT] cleaned ${cleaned} expired entries`);
  }
}, 5 * 60 * 1000).unref(); // unref zaroori — warna process exit nahi hoga

// ═══════════════════════════════════════════════════════════════════
// 🛡️ MIDDLEWARE
// ═══════════════════════════════════════════════════════════════════

// 1. CORS (Frontend ko connect hone do)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. JSON Body Parser
app.use(express.json({ limit: '1mb' }));

// 3. Serve Frontend (index.html, config.js)
app.use(express.static('public'));

// 4. Serve Assets (webbanner.png, community.png, Welcome.png)
// 👈 YEH LINE IMAGES KO FIX KAREGI
app.use('/assets', express.static('assets'));

// ═══════════════════════════════════════════════════════════════════
// 📡 API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════

// Health Check
app.get('/', (req, res) => {
  res.json({
    ok: true,
    bot: CONFIG.BOT_NAME,
    version: CONFIG.BOT_VERSION,
    status: 'Server is running'
  });
});

// POST /api/pair
// aaj isko rewrite kiya — rate limits ke sath
// flow: validate → IP cooldown → number cooldown → global limit → session limit → actual pair
app.post('/api/pair', async (req, res) => {
  try {
    const { number } = req.body || {};
    if (!number) {
      return res.status(400).json({ success: false, error: 'Number is required.' });
    }

    let cleanNum;
    try {
      cleanNum = sanitizeNumber(number);
    } catch {
      return res.status(400).json({ success: false, error: 'Invalid phone number format.' });
    }

    // ─── Rate limit check 1: IP cooldown ───
    const ip = getClientIp(req);
    const ipWait = checkIpCooldown(ip);
    if (ipWait > 0) {
      logger.warn(`[RATE-LIMIT] IP blocked: ${ip} — wait ${ipWait}s`);
      return res.status(429).json({
        success: false,
        error: `Too many attempts from this IP. Wait ${ipWait} seconds.`,
        retryAfter: ipWait
      });
    }

    // ─── Rate limit check 2: number cooldown ───
    // agar user ne same number pehle try kiya tha to wait karwao
    // ye especially tab kaam ata hai jab wo pair code galat dalta hai
    // aur bar bar try karta hai — usko thora rukna chahiye
    const numWait = checkNumberCooldown(cleanNum);
    if (numWait > 0) {
      logger.warn(`[RATE-LIMIT] Number blocked: ${cleanNum} — wait ${numWait}s`);
      return res.status(429).json({
        success: false,
        error: `This number was requested recently. Wait ${numWait} seconds.`,
        retryAfter: numWait
      });
    }

    // ─── Rate limit check 3: global abuse protection ───
    if (isGlobalLimitReached()) {
      logger.warn(`[RATE-LIMIT] Global limit hit — ${GLOBAL_MAX_ATTEMPTS}/hour`);
      return res.status(429).json({
        success: false,
        error: 'Server is busy right now. Please try again later.'
      });
    }

    // ─── Original session limit check ───
    if (activeSessions.size >= CONFIG.MAX_SESSIONS && !activeSessions.has(cleanNum)) {
      return res.status(429).json({ success: false, error: `Max limit of ${CONFIG.MAX_SESSIONS} sessions reached.` });
    }

    // ─── Mark cooldown PEHLE hi — agar createPairingCode fail bhi ho to cooldown active rahe ───
    // ye maine aaj socha — pehle soch raha tha baad mein set karunga but agar error aya
    // to user bar bar try karta rahega aur log spam hoga. isliye abhi set kar raha hoon
    pairIpCooldown.set(ip, Date.now());
    pairNumberCooldown.set(cleanNum, Date.now());
    globalAttempts.push(Date.now());

    // Create pairing code
    const code = await createPairingCode(cleanNum);
    return res.json({ success: true, code });

  } catch (err) {
    logger.error('Pair API Error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/status
app.get('/api/status', (req, res) => {
  try {
    const sessions = getSessionList();
    res.json({
      success: true,
      totalSessions: sessions.length,
      maxSessions: CONFIG.MAX_SESSIONS,
      sessions,
    });
  } catch (err) {
    logger.error('Status API Error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch status.' });
  }
});

// POST /api/unpair
// ye endpoint pe bhi thora rate limit laga diya
// warna koi banda bar bar unpair kare to sessions aur sessions_data
// par load parega — 1 min mein ek number sirf ek dafa unpair ho sake
const unpairCooldown = new Map();
const UNPAIR_COOLDOWN = 60 * 1000;

app.post('/api/unpair', async (req, res) => {
  try {
    const { number } = req.body || {};
    if (!number) {
      return res.status(400).json({ success: false, error: 'Number is required.' });
    }
    const cleanNum = sanitizeNumber(number);

    // quick cooldown check — same number dobara 1 min tak unpair nahi kar sakta
    const lastUnpair = unpairCooldown.get(cleanNum) || 0;
    if (Date.now() - lastUnpair < UNPAIR_COOLDOWN) {
      return res.status(429).json({ success: false, error: 'Please wait before unpairing again.' });
    }
    unpairCooldown.set(cleanNum, Date.now());

    const ok = await unpairUser(cleanNum);
    return res.json({ success: ok });
  } catch (err) {
    logger.error('Unpair API Error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
// 🚀 BOOT & PORT BINDING (CRITICAL CLOUD FIX)
// ═══════════════════════════════════════════════════════════════════

// Bot-Hosting uses SERVER_PORT. Others use PORT.
const port = process.env.SERVER_PORT || process.env.PORT || CONFIG.PORT || 3000;

(async () => {
  try {
    // Initialize /tmp/sessions folder
    await initSessionManager();

    // Bind to 0.0.0.0 so cloud platforms can route traffic
    app.listen(port, '0.0.0.0', () => {
      logger.success(`🌐 ARSLAN MDX running on 0.0.0.0:${port}`);
    });
  } catch (err) {
    logger.error('Server boot failed:', err);
    process.exit(1);
  }
})();