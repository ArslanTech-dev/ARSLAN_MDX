/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  ⭐ INDEX.JS — ARSLAN MDX · Ultra Strong Public Edition (v4.0)   ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  • Channel Follow Fix (JID + Invite dual fallback)               ║
 * ║  • Channel Auto-React Engine                                     ║
 * ║  • Connection Health Monitor (auto-reconnect)                    ║
 * ║  • Session Recovery + Retry Protection                           ║
 * ║  • Memory Watchdog                                               ║
 * ║  • Graceful Shutdown Handler                                     ║
 * ║  • Public MAX_SESSIONS + Auto Cleanup                            ║
 * ║  • Dynamic Android Identity (ViewOnce Fix)                       ║
 * ║  • Robust Welcome (Image + Short Caption only)                   ║
 * ║  • Legendary Banner                                              ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  fetchLatestWaWebVersion,
  Browsers
} from '@whiskeysockets/baileys';

import { Boom } from '@hapi/boom';
import pino from 'pino';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

import { CONFIG } from './config.js';
import {
  ensureSessionRoot,
  getSessionPath,
  deleteSession,
  listStoredSessions
} from './utils/sessionManager.js';
import { setUser, removeUser } from './utils/database.js';
import logger from './utils/logger.js';
import { formatPairingCode } from './pair.js';
import { handleMessage, setupEvents } from './handlers/message.js';

// ═══════════════════════════════════════════════════════════════════
// 🌐 GLOBAL STATE
// ═══════════════════════════════════════════════════════════════════
export const activeSessions = new Map();
const pendingPairings = new Map();
const sessionStatus = new Map();

// 🆕 Reconnect tracking (prevent infinite loop)
const reconnectAttempts = new Map();
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

// 🆕 Per-channel react rate limit
const channelReactLastTs = new Map();
const channelReactFailed = new Set();

// 🆕 Health monitor timers
const healthTimers = new Map();

const baileysLogger = pino({ level: 'silent' });
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const WELCOME_IMAGE_PATH = path.join(__dirname, 'assets', 'Welcome.png');
const LOGO_PATH = path.join(__dirname, 'assets', 'logo.png');
const WELCOME_FLAG_FILE = path.join(CONFIG.DATA_DIR, 'welcome_sent.json');
const SESSION_STATE_FILE = path.join(CONFIG.DATA_DIR, 'session_state.json');

const FALLBACK_WA_VERSION = [2, 3000, 1058448691];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ═══════════════════════════════════════════════════════════════════
// 🎨 LEGENDARY CYBERPUNK BANNER
// ═══════════════════════════════════════════════════════════════════
function displayBanner() {
  const c = {
    reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
    cyan: '\x1b[36m', purple: '\x1b[35m', magenta: '\x1b[95m',
    green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m',
    blue: '\x1b[34m', white: '\x1b[37m'
  };

  const mem = process.memoryUsage();
  const rssMB = (mem.rss / 1024 / 1024).toFixed(1);
  const heapMB = (mem.heapUsed / 1024 / 1024).toFixed(1);
  const totalMemGB = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
  const cpuModel = os.cpus()[0]?.model?.trim().slice(0, 35) || 'Unknown CPU';
  const cores = os.cpus().length;

  console.log(`
${c.purple}${c.bold}██████████████████████████████████████████████████████████████████████${c.reset}
${c.purple}${c.bold}██${c.reset}                                                                  ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.cyan}${c.bold} █████╗ ██████╗ ███████╗██╗      █████╗ ███╗   ██╗${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.cyan}${c.bold}██╔══██╗██╔══██╗██╔════╝██║     ██╔══██╗████╗  ██║${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.blue}${c.bold}███████║██████╔╝███████╗██║     ███████║██╔██╗ ██║${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.blue}${c.bold}██╔══██║██╔══██╗╚════██║██║     ██╔══██║██║╚██╗██║${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.magenta}${c.bold}██║  ██║██║  ██║███████║███████╗██║  ██║██║ ╚████║${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}   ${c.magenta}${c.bold}╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═══╝${c.reset}                 ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}                                                                  ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}          ${c.yellow}${c.bold}⚡  M U L T I - D E V I C E   C O R E  ⚡${c.reset}               ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██${c.reset}          ${c.dim}Build 4.0.0 · ULTRA PUBLIC EDITION${c.reset}                  ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██████████████████████████████████████████████████████████████████████${c.reset}

${c.cyan}╔══════════════════════════════════════════════════════════════════════╗${c.reset}
${c.cyan}║${c.reset} ${c.green}● SYSTEM KERNEL${c.reset}                                                    ${c.cyan}║${c.reset}
${c.cyan}╠══════════════════════════════════════════════════════════════════════╣${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ ENGINE     ${c.reset}: ${c.white}StableBail (Qadeer Patched)${c.reset}                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ NODE.JS    ${c.reset}: ${c.white}${process.version}${c.reset}                                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ PLATFORM   ${c.reset}: ${c.white}${os.platform()} ${os.arch()}${c.reset}                                      ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ CPU        ${c.reset}: ${c.white}${cpuModel} (${cores}c)${c.reset}          ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ RAM        ${c.reset}: ${c.white}${rssMB} MB · ${heapMB} MB Heap · ${totalMemGB} GB Total${c.reset}  ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ MAX SESS   ${c.reset}: ${c.white}${CONFIG.MAX_SESSIONS}${c.reset}                                            ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ WA PIN     ${c.reset}: ${c.white}${FALLBACK_WA_VERSION.join('.')}${c.reset}                               ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ MODE       ${c.reset}: ${c.green}${c.bold}PUBLIC${c.reset}                                             ${c.cyan}║${c.reset}
${c.cyan}╚══════════════════════════════════════════════════════════════════════╝${c.reset}

${c.magenta}╔══════════════════════════════════════════════════════════════════════╗${c.reset}
${c.magenta}║${c.reset} ${c.red}🛡️ SECURITY PROTOCOLS${c.reset}                                              ${c.magenta}║${c.reset}
${c.magenta}╠══════════════════════════════════════════════════════════════════════╣${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Anti-Delete Engine Online                                  ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Anti-Call Shield Active                                   ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Anti-Link + Anti-Badwords Guard                           ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} ViewOnce Stealth Cache Engine                            ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Dynamic Android Identity (ViewOnce Fix)                   ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Status Auto-Saver + Like/Reply Saver                     ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Channel Auto-React Engine                                ${c.magenta}║${c.reset}
${c.magenta}║${c.reset} ${c.green}[✓]${c.reset} Health Monitor + Auto-Reconnect                          ${c.magenta}║${c.reset}
${c.magenta}╚══════════════════════════════════════════════════════════════════════╝${c.reset}

${c.yellow}  ─── ${c.bold}ARSLAN TECH${c.reset}${c.yellow} ─── ${c.dim}Engineered to perfection${c.reset}${c.yellow} ───${c.reset}
${c.purple}  ${c.bold}💖 Dedicated to: Brown Hair Wali (Saba — My Everything)${c.reset}
${c.purple}  ${c.bold}🖤 © 2026 ARSLAN MDX · Ultra Public Edition${c.reset}
`);
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 WELCOME FLAG PERSISTENCE
// ═══════════════════════════════════════════════════════════════════
function readWelcomeFlags() {
  try {
    if (fs.existsSync(WELCOME_FLAG_FILE)) return fs.readJsonSync(WELCOME_FLAG_FILE) || {};
  } catch {}
  return {};
}

function writeWelcomeFlags(flags) {
  try {
    fs.ensureDirSync(path.dirname(WELCOME_FLAG_FILE));
    fs.writeJsonSync(WELCOME_FLAG_FILE, flags, { spaces: 2 });
  } catch (err) {
    logger.error(`[WELCOME] Flag write failed: ${err.message}`);
  }
}

function hasWelcomed(number) {
  return readWelcomeFlags()[number] === true;
}

function markWelcomed(number) {
  const flags = readWelcomeFlags();
  flags[number] = true;
  writeWelcomeFlags(flags);
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 SESSION STATE PERSISTENCE (for crash recovery)
// ═══════════════════════════════════════════════════════════════════
function readSessionState() {
  try {
    if (fs.existsSync(SESSION_STATE_FILE)) return fs.readJsonSync(SESSION_STATE_FILE) || {};
  } catch {}
  return {};
}

function writeSessionState(state) {
  try {
    fs.ensureDirSync(path.dirname(SESSION_STATE_FILE));
    fs.writeJsonSync(SESSION_STATE_FILE, state, { spaces: 2 });
  } catch (err) {
    logger.error(`[SESSION] State write failed: ${err.message}`);
  }
}

function saveSessionStatus(number, status) {
  const state = readSessionState();
  state[number] = { status, ts: Date.now() };
  writeSessionState(state);
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 DYNAMIC BROWSER IDENTITY (ViewOnce Fix)
// ═══════════════════════════════════════════════════════════════════
function getBrowserIdentity(registered) {
  try {
    if (registered) {
      if (typeof Browsers.androidPhone === 'function') return Browsers.androidPhone('Chrome');
      if (typeof Browsers.android === 'function') return Browsers.android('13');
      return ['Android', 'Chrome', '13.0'];
    }
    if (typeof Browsers.macOS === 'function') return Browsers.macOS('Safari');
    return ['Mac OS', 'Safari', '17.0'];
  } catch {
    return ['Android', 'Chrome', '13.0'];
  }
}

function getCompanionPlatform(registered) {
  return registered ? 'Chrome (Android)' : 'Safari (Mac OS)';
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 RECONNECT LOOP PROTECTION
// ═══════════════════════════════════════════════════════════════════
function checkReconnectLimit(number) {
  const now = Date.now();
  const attempts = (reconnectAttempts.get(number) || []).filter(ts => now - ts < RECONNECT_WINDOW_MS);
  reconnectAttempts.set(number, attempts);
  return attempts.length < MAX_RECONNECT_ATTEMPTS;
}

function recordReconnect(number) {
  const attempts = reconnectAttempts.get(number) || [];
  attempts.push(Date.now());
  reconnectAttempts.set(number, attempts);
}

function resetReconnect(number) {
  reconnectAttempts.delete(number);
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 HEALTH MONITOR (per session)
// ═══════════════════════════════════════════════════════════════════
function startHealthMonitor(number, sock) {
  // Clear any existing timer
  if (healthTimers.has(number)) {
    clearInterval(healthTimers.get(number));
  }

  const timer = setInterval(async () => {
    try {
      const currentSock = activeSessions.get(number);
      if (!currentSock) {
        clearInterval(timer);
        healthTimers.delete(number);
        return;
      }

      // Check connection state
      if (!currentSock.user?.id) {
        logger.warn(`[HEALTH] ${number} — no user ID, session may be dead`);
        return;
      }

      // Send presence update as health check
      try {
        await currentSock.sendPresenceUpdate('available');
      } catch (e) {
        logger.warn(`[HEALTH] ${number} — presence check failed: ${e.message}`);
      }
    } catch (e) {
      logger.error(`[HEALTH] ${number} — monitor error: ${e.message}`);
    }
  }, 60 * 1000); // Every 60 seconds

  timer.unref?.();
  healthTimers.set(number, timer);
}

function stopHealthMonitor(number) {
  if (healthTimers.has(number)) {
    clearInterval(healthTimers.get(number));
    healthTimers.delete(number);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 MEMORY WATCHDOG
// ═══════════════════════════════════════════════════════════════════
let memoryWarned = false;

setInterval(() => {
  try {
    const mem = process.memoryUsage();
    const rssMB = mem.rss / 1024 / 1024;
    const heapMB = mem.heapUsed / 1024 / 1024;

    if (rssMB > 400 && !memoryWarned) {
      logger.warn(`[MEMORY] ⚠️ High memory: ${rssMB.toFixed(1)} MB RSS, ${heapMB.toFixed(1)} MB Heap`);
      memoryWarned = true;
    } else if (rssMB < 300) {
      memoryWarned = false;
    }
  } catch {}
}, 5 * 60 * 1000).unref?.();

// ═══════════════════════════════════════════════════════════════════
// 🚀 INIT SESSION MANAGER
// ═══════════════════════════════════════════════════════════════════
export async function initSessionManager() {
  displayBanner();
  logger.info(`[BOOT] Starting ${CONFIG.BOT_NAME} Ultra Public Core...`);
  await sleep(300);

  await ensureSessionRoot();
  logger.info(`[BOOT] Storage mounted: ${CONFIG.SESSION_DIR}`);
  await sleep(300);

  const storedSessions = await listStoredSessions();
  const maxSessions = CONFIG.MAX_SESSIONS || 10;

  if (storedSessions.length > 0) {
    const toLoad = storedSessions.slice(0, maxSessions);

    if (storedSessions.length > maxSessions) {
      logger.warn(`[BOOT] ${storedSessions.length} sessions found, loading first ${maxSessions}`);
    }

    logger.info(`🔄 Reconnecting ${toLoad.length} session(s)...`);

    for (const number of toLoad) {
      startBotForUser(number, false).catch((err) =>
        logger.error(`[Auto-Connect] Failed for ${number}: ${err.message}`)
      );
      await sleep(1500);
    }
  } else {
    logger.warn(`⏳ No saved sessions. Waiting for new pairing...`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📢 CHANNEL FOLLOW (JID + Invite dual fallback)
// ═══════════════════════════════════════════════════════════════════
async function followChannel(sock, channel) {
  const jid = typeof channel === 'object' ? channel.jid : null;
  const url = typeof channel === 'object' ? channel.url : channel;
  const name = typeof channel === 'object' ? (channel.name || '') : '';
  const label = name || jid || url;

  // Method 1: Direct JID follow
  if (jid && jid.endsWith('@newsletter')) {
    try {
      await sock.newsletterFollow(jid);
      logger.info(`✅ [CHANNEL] Followed via JID: ${label} (${jid})`);
      return true;
    } catch (e) {
      logger.warn(`[CHANNEL] JID follow failed (${label}): ${e.message}`);
    }
  }

  // Method 2: Invite code → metadata → follow
  if (url) {
    try {
      const code = String(url).match(/\/channel\/([A-Za-z0-9]+)/)?.[1];
      if (!code) return false;

      const meta = await sock.newsletterMetadata('invite', code);
      if (meta?.id) {
        await sock.newsletterFollow(meta.id);
        logger.info(`✅ [CHANNEL] Followed via invite: ${label} (${meta.id})`);
        return true;
      }
    } catch (e) {
      logger.warn(`[CHANNEL] Invite follow failed (${label}): ${e.message}`);
    }
  }

  logger.warn(`[CHANNEL] ❌ Could not follow ${label} — add JID to config`);
  return false;
}

async function followAllChannels(sock) {
  const channels = CONFIG.FOLLOW_CHANNELS || [];
  let success = 0;
  let fail = 0;

  for (const channel of channels) {
    const ok = await followChannel(sock, channel);
    if (ok) success++;
    else fail++;
    await sleep(1500);
  }

  if (success > 0 || fail > 0) {
    logger.info(`[CHANNEL] Follow summary: ${success} ✅ / ${fail} ❌`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 CHANNEL AUTO-REACT
// ═══════════════════════════════════════════════════════════════════
async function handleChannelReaction(sock, msg, sessionNumber) {
  try {
    const remoteJid = msg?.key?.remoteJid;
    if (!remoteJid || !remoteJid.endsWith('@newsletter')) return;
    if (msg.key.fromMe) return;
    if (!msg.message) return;

    if (CONFIG.CHANNEL_REACT?.enabled === false) return;

    const now = Date.now();
    const minDelay = CONFIG.CHANNEL_REACT?.minDelayMs ?? 500;
    const lastTs = channelReactLastTs.get(remoteJid) || 0;

    if (now - lastTs < minDelay) return;
    if (channelReactFailed.has(remoteJid)) return;

    const emojis = CONFIG.CHANNEL_REACT?.emojis || ['❤️', '🔥', '👍', '💯', '⭐', '💎', '🎉', '👏'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];

    try {
      await sock.sendMessage(remoteJid, {
        react: { text: emoji, key: msg.key }
      });
      channelReactLastTs.set(remoteJid, now);
      logger.info(`[🐳 CHANNEL REACT] Session ${sessionNumber} → ${emoji} on ${remoteJid.slice(0, 20)}...`);
    } catch (e) {
      channelReactFailed.add(remoteJid);
      logger.warn(`[CHANNEL REACT] ❌ Failed: ${e.message} (will skip)`);
    }
  } catch (e) {
    logger.error(`[CHANNEL REACT] Error: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🎁 ROBUST WELCOME (Image + Short Caption only)
// ═══════════════════════════════════════════════════════════════════
async function resolveWelcomeImage() {
  const candidates = [
    WELCOME_IMAGE_PATH,
    LOGO_PATH,
    path.join(__dirname, 'assets', 'community.png'),
    path.join(__dirname, 'assets', 'owner.png')
  ];
  for (const p of candidates) {
    try {
      if (await fs.pathExists(p)) return p;
    } catch {}
  }
  return null;
}

async function sendWelcomeMessage(sock, number, { retries = 4 } = {}) {
  const digitsOnly = String(number).replace(/\D/g, '');
  const selfJid = `${digitsOnly}@s.whatsapp.net`;

  const imagePath = await resolveWelcomeImage();
  const caption = CONFIG.WELCOME_IMAGE_CAPTION || `⚡ *${CONFIG.BOT_NAME}* ⚡\n> _Powered by Arslan Tech_`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`[WELCOME] Attempt ${attempt}/${retries} → ${selfJid}`);
      await sleep(2500 * attempt);

      let sent = false;

      // Image + short caption (primary)
      if (imagePath) {
        try {
          const imgBuffer = fs.readFileSync(imagePath);
          await sock.sendMessage(selfJid, {
            image: imgBuffer,
            caption,
            mimetype: 'image/png'
          });
          sent = true;
        } catch (e) {
          logger.warn(`[WELCOME] Image send failed: ${e.message}`);
        }
      }

      // Caption text fallback (if image unavailable)
      if (!sent) {
        try {
          await sock.sendMessage(selfJid, { text: caption });
          sent = true;
          logger.info(`[WELCOME] Image unavailable — sent text fallback`);
        } catch (e) {
          logger.warn(`[WELCOME] Text fallback failed: ${e.message}`);
        }
      }

      if (sent) {
        markWelcomed(digitsOnly);
        logger.info(`✅ [WELCOME] Sent to linked number: ${digitsOnly}`);
        return true;
      }
    } catch (err) {
      logger.warn(`[WELCOME] Attempt ${attempt} failed: ${err.message}`);
    }
  }

  logger.error(`❌ [WELCOME] All retries failed for ${digitsOnly}`);
  return false;
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 START BOT FOR USER
// ═══════════════════════════════════════════════════════════════════
export async function startBotForUser(number, isNew = false) {
  if (activeSessions.has(number)) return activeSessions.get(number);

  // MAX_SESSIONS check
  const maxSessions = CONFIG.MAX_SESSIONS || 10;
  if (activeSessions.size >= maxSessions && isNew) {
    throw new Error(`Max sessions reached (${maxSessions})`);
  }

  const { state, saveCreds } = await useMultiFileAuthState(getSessionPath(number));

  // WA Version fetch
  let version;
  try {
    const wa = await fetchLatestWaWebVersion();
    version = wa.version;
    logger.info(`[Baileys] WA v${version.join('.')}, isLatest: ${wa.isLatest}`);
  } catch {
    version = FALLBACK_WA_VERSION;
    logger.warn(`[Baileys] Fallback WA pin: ${version.join('.')}`);
  }

  const registered = !!state.creds?.registered;

  const sock = makeWASocket({
    version,
    logger: baileysLogger,
    printQRInTerminal: false,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, baileysLogger)
    },
    browser: getBrowserIdentity(registered),
    companionPlatformDisplay: getCompanionPlatform(registered),
    countryCode: 'PK',
    generateHighQualityLinkPreview: true,
    markOnlineOnConnect: true,
    syncFullHistory: false,
    connectTimeoutMs: 60_000,
    defaultQueryTimeoutMs: 60_000
  });

  activeSessions.set(number, sock);
  sessionStatus.set(number, { status: 'connecting', since: Date.now() });
  saveSessionStatus(number, 'connecting');

  sock.ev.on('creds.update', saveCreds);
  setupEvents(sock, number);

  let hasOpenedOnce = false;
  let pairingRequested = false;
  let pairingReady = false;
  let welcomeInProgress = false;

  sock.ev.on('pair-device', () => {
    logger.info(`[Pairing] Server ready for pairing code.`);
    pairingReady = true;
  });

  sock.ev.on('messages.upsert', async (m) => {
    for (const msg of m.messages) {
      if (!msg.message) continue;

      // Channel auto-react
      if (msg.key?.remoteJid?.endsWith('@newsletter')) {
        handleChannelReaction(sock, msg, number).catch(() => {});
      }

      try {
        await handleMessage(sock, msg, number);
      } catch (err) {
        logger.error(`[UPSERT] ${err.message}`);
      }
    }
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // ─── PAIRING CODE HANDLER ───
    if (qr && pendingPairings.has(number) && !sock.authState.creds.registered && !pairingRequested) {
      pairingRequested = true;
      const pending = pendingPairings.get(number);

      try {
        let waitAttempts = 0;
        while (!pairingReady && waitAttempts < 10) {
          await sleep(500);
          waitAttempts++;
        }
        const raw = await sock.requestPairingCode(number);
        const code = formatPairingCode(raw);
        logger.info(`\n🔐 [PAIRING] Code: ${code}\n`);
        pending.resolve(code);
      } catch (err) {
        pending.reject(new Error(`Pairing failed: ${err.message}`));
      } finally {
        pendingPairings.delete(number);
        pairingRequested = false;
      }
    }

    // ─── SESSION OPEN ───
    if (connection === 'open') {
      hasOpenedOnce = true;
      resetReconnect(number); // 🆕 reset reconnect counter
      logger.info(`\n✅ [SESSION OPEN] ${number} is now connected!\n`);
      sessionStatus.set(number, { status: 'connected', since: Date.now() });
      saveSessionStatus(number, 'connected');

      await setUser(number, {
        number,
        jid: sock.user?.id,
        name: sock.user?.name || '',
        status: 'connected'
      }).catch(() => {});

      // 🆕 Start health monitor
      startHealthMonitor(number, sock);

      // Welcome (linked number only)
      const digits = String(number).replace(/\D/g, '');
      if (!welcomeInProgress && (isNew || !hasWelcomed(digits))) {
        welcomeInProgress = true;
        sendWelcomeMessage(sock, digits)
          .catch((err) => logger.error(`[WELCOME] ${err.message}`))
          .finally(() => { welcomeInProgress = false; });
      }

      // Channel follow
      followAllChannels(sock).catch(() => {});
    }

    // ─── SESSION CLOSE ───
    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      activeSessions.delete(number);
      sessionStatus.delete(number);
      stopHealthMonitor(number); // 🆕 stop health monitor
      saveSessionStatus(number, 'disconnected');

      // 405 — client too old
      if (code === 405) {
        logger.warn(`[RECONNECT] 405 client_too_old — purging session`);
        await deleteSession(number).catch(() => {});
        await removeUser(number).catch(() => {});
        resetReconnect(number);
        return;
      }

      // Logged out
      if (code === DisconnectReason.loggedOut) {
        logger.warn(`[RECONNECT] Logged out — purging session`);
        await deleteSession(number).catch(() => {});
        await removeUser(number).catch(() => {});
        resetReconnect(number);
        return;
      }

      // 515 — restart required (normal during pairing)
      if (code === 515) {
        logger.info(`[RECONNECT] 515 restart — retry in 3s`);
        setTimeout(() => {
          startBotForUser(number, false).catch(() => {});
        }, 3000);
        return;
      }

      // First connect fail (pairing failed)
      if (!hasOpenedOnce) {
        await deleteSession(number).catch(() => {});
        const pending = pendingPairings.get(number);
        if (pending) pending.reject(new Error('Pairing failed.'));
        resetReconnect(number);
        return;
      }

      // 🆕 Reconnect loop protection
      if (!checkReconnectLimit(number)) {
        logger.error(`[RECONNECT] ${number} — max retries reached, giving up. Manual restart required.`);
        return;
      }

      recordReconnect(number);
      logger.info(`[RECONNECT] Disconnected (${code || 'unknown'}) — retry in 3s`);
      setTimeout(() => {
        startBotForUser(number, false).catch(() => {});
      }, 3000);
    }
  });

  return sock;
}

// ═══════════════════════════════════════════════════════════════════
// 🔐 PAIRING CODE CREATION (with auto-cleanup)
// ═══════════════════════════════════════════════════════════════════
export async function createPairingCode(number) {
  if (!activeSessions.has(number)) await deleteSession(number);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pendingPairings.delete(number);
      reject(new Error('Pairing timeout.'));
    }, 90000);

    pendingPairings.set(number, {
      resolve: (c) => { clearTimeout(timeout); resolve(c); },
      reject: (e) => { clearTimeout(timeout); reject(e); }
    });

    startBotForUser(number, true)
      .then(() => {
        // Auto-cleanup unpaired session after 10 min
        setTimeout(async () => {
          const sock = activeSessions.get(number);
          if (!sock?.user?.id && !sock?.authState?.creds?.registered) {
            logger.warn(`[CLEANUP] Unpaired session ${number} — deleting`);
            activeSessions.delete(number);
            sessionStatus.delete(number);
            await deleteSession(number).catch(() => {});
          }
        }, 10 * 60 * 1000);
      })
      .catch((err) => {
        clearTimeout(timeout);
        pendingPairings.delete(number);
        reject(err);
      });
  });
}

// ═══════════════════════════════════════════════════════════════════
// 🗑️ UNPAIR USER
// ═══════════════════════════════════════════════════════════════════
export async function unpairUser(number) {
  const sock = activeSessions.get(number);
  try {
    if (sock) {
      await sock.logout().catch(() => {});
      activeSessions.delete(number);
      sessionStatus.delete(number);
    }
    stopHealthMonitor(number);
    resetReconnect(number);
    await deleteSession(number);
    await removeUser(number);
    return true;
  } catch {
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📋 SESSION LIST
// ═══════════════════════════════════════════════════════════════════
export function getSessionList() {
  const out = [];
  for (const [number, sock] of activeSessions.entries()) {
    const meta = sessionStatus.get(number) || { status: 'unknown' };
    out.push({
      number,
      name: sock.user?.name || '',
      status: meta.status,
      since: meta.since
    });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 GRACEFUL SHUTDOWN
// ═══════════════════════════════════════════════════════════════════
async function gracefulShutdown(signal) {
  logger.warn(`\n[SHUTDOWN] ${signal} received — closing sessions gracefully...`);

  // Stop all health monitors
  for (const [number] of healthTimers) {
    stopHealthMonitor(number);
  }

  // Close all sessions
  for (const [number, sock] of activeSessions.entries()) {
    try {
      logger.info(`[SHUTDOWN] Closing ${number}...`);
      await sock.end?.().catch?.(() => {});
    } catch {}
  }

  logger.info(`[SHUTDOWN] All sessions closed. Goodbye.`);
  await sleep(500);
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ═══════════════════════════════════════════════════════════════════
// 🆕 UNCAUGHT ERROR HANDLERS (prevent crash)
// ═══════════════════════════════════════════════════════════════════
process.on('uncaughtException', (err) => {
  logger.error(`[UNCAUGHT] ${err.message}`);
  logger.error(err.stack);
});

process.on('unhandledRejection', (reason) => {
  logger.error(`[UNHANDLED] ${reason}`);
});