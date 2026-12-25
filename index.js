/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  ⭐ INDEX.JS — ARSLAN MDX · Public Edition (v3.0)                ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  • Channel Follow Fix (JID + invite dual fallback)               ║
 * ║  • Channel React Feature (auto-react to @newsletter posts)       ║
 * ║  • Public-ready MAX_SESSIONS + Auto-Cleanup                      ║
 * ║  • Dynamic Android Identity (ViewOnce 100% Fix)                  ║
 * ║  • Robust Welcome + Legendary Banner                             ║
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

// 🆕 Per-channel react rate limit
const channelReactLastTs = new Map();

// 🆕 Track failed channel reacts to avoid log spam
const channelReactFailed = new Set();

const baileysLogger = pino({ level: 'silent' });
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const WELCOME_IMAGE_PATH = path.join(__dirname, 'assets', 'Welcome.png');
const LOGO_PATH = path.join(__dirname, 'assets', 'logo.png');
const WELCOME_FLAG_FILE = path.join(CONFIG.DATA_DIR, 'welcome_sent.json');

const FALLBACK_WA_VERSION = [2, 3000, 1058448691];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ═══════════════════════════════════════════════════════════════════
// 🎨 LEGENDARY BANNER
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
  const totalMemGB = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
  const cpuModel = os.cpus()[0]?.model?.trim().slice(0, 35) || 'Unknown CPU';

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
${c.purple}${c.bold}██${c.reset}          ${c.dim}Build 3.0.0 · PUBLIC EDITION · Ultra Engine${c.reset}          ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██████████████████████████████████████████████████████████████████████${c.reset}

${c.cyan}╔══════════════════════════════════════════════════════════════════════╗${c.reset}
${c.cyan}║${c.reset} ${c.green}● SYSTEM KERNEL${c.reset}                                                    ${c.cyan}║${c.reset}
${c.cyan}╠══════════════════════════════════════════════════════════════════════╣${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ ENGINE     ${c.reset}: ${c.white}StableBail (Qadeer Patched)${c.reset}                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ NODE.JS    ${c.reset}: ${c.white}${process.version}${c.reset}                                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ PLATFORM   ${c.reset}: ${c.white}${os.platform()} ${os.arch()}${c.reset}                                      ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ CPU        ${c.reset}: ${c.white}${cpuModel}${c.reset}            ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ RAM        ${c.reset}: ${c.white}${rssMB} MB Bot · ${totalMemGB} GB Total${c.reset}   ${c.cyan}║${c.reset}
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
${c.magenta}╚══════════════════════════════════════════════════════════════════════╝${c.reset}

${c.yellow}  ─── ${c.bold}ARSLAN TECH${c.reset}${c.yellow} ─── ${c.dim}Engineered to perfection${c.reset}${c.yellow} ───${c.reset}
${c.purple}  ${c.bold}💖 Dedicated to: Brown Hair Wali (Saba — My Everything)${c.reset}
${c.purple}  ${c.bold}🖤 © 2026 ARSLAN MDX · Public Edition${c.reset}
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
function hasWelcomed(number) { return readWelcomeFlags()[number] === true; }
function markWelcomed(number) {
  const flags = readWelcomeFlags();
  flags[number] = true;
  writeWelcomeFlags(flags);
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
// 🚀 INIT SESSION MANAGER
// ═══════════════════════════════════════════════════════════════════
export async function initSessionManager() {
  displayBanner();
  logger.info(`[BOOT] Starting ${CONFIG.BOT_NAME} Public Core...`);
  await sleep(300);
  await ensureSessionRoot();
  logger.info(`[BOOT] Storage mounted: ${CONFIG.SESSION_DIR}`);
  await sleep(300);

  const storedSessions = await listStoredSessions();
  const maxSessions = CONFIG.MAX_SESSIONS || 10;

  if (storedSessions.length > 0) {
    const toLoad = storedSessions.slice(0, maxSessions);
    if (storedSessions.length > maxSessions) {
      logger.warn(`[BOOT] ${storedSessions.length} sessions found, loading first ${maxSessions} (MAX_SESSIONS limit)`);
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
// 📢 CHANNEL FOLLOW — DUAL FALLBACK (JID + Invite)
// ═══════════════════════════════════════════════════════════════════
async function followChannel(sock, channel) {
  // Normalize channel format
  const jid = typeof channel === 'object' ? channel.jid : null;
  const url = typeof channel === 'object' ? channel.url : channel;
  const name = typeof channel === 'object' ? (channel.name || '') : '';
  const label = name || jid || url;

  // ─── Method 1: Direct JID follow (most reliable with Android identity) ───
  if (jid && jid.endsWith('@newsletter')) {
    try {
      await sock.newsletterFollow(jid);
      logger.info(`✅ [CHANNEL] Followed via JID: ${label} (${jid})`);
      return true;
    } catch (e) {
      logger.warn(`[CHANNEL] JID follow failed (${label}): ${e.message}`);
    }
  }

  // ─── Method 2: Invite code → metadata → follow ───
  if (url) {
    try {
      const code = String(url).match(/\/channel\/([A-Za-z0-9]+)/)?.[1];
      if (!code) return false;

      // Android identity ke sath newsletterMetadata protobuf return karta hai
      // jo JSON.parse fail karta hai — silent fail handle karo
      const meta = await sock.newsletterMetadata('invite', code);
      if (meta?.id) {
        await sock.newsletterFollow(meta.id);
        logger.info(`✅ [CHANNEL] Followed via invite: ${label} (${meta.id})`);
        return true;
      }
    } catch (e) {
      // Android identity pe binary response — silently skip
      logger.warn(`[CHANNEL] Invite follow failed (${label}): ${e.message}`);
    }
  }

  logger.warn(`[CHANNEL] ❌ Could not follow ${label} — add JID to config for reliable follow`);
  return false;
}

async function followAllChannels(sock) {
  const channels = CONFIG.FOLLOW_CHANNELS || [];
  let successCount = 0;
  let failCount = 0;

  for (const channel of channels) {
    const ok = await followChannel(sock, channel);
    if (ok) successCount++;
    else failCount++;
    await sleep(1500);
  }

  if (successCount > 0 || failCount > 0) {
    logger.info(`[CHANNEL] Follow summary: ${successCount} ✅ / ${failCount} ❌`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 CHANNEL AUTO-REACT (React to @newsletter posts)
// ═══════════════════════════════════════════════════════════════════
async function handleChannelReaction(sock, msg, sessionNumber) {
  try {
    // Only react if:
    //   1. Message is from a newsletter channel
    //   2. Not our own sent message
    //   3. Has actual content
    //   4. Feature enabled in config
    const remoteJid = msg?.key?.remoteJid;
    if (!remoteJid || !remoteJid.endsWith('@newsletter')) return;
    if (msg.key.fromMe) return;
    if (!msg.message) return;

    if (CONFIG.CHANNEL_REACT?.enabled === false) return;

    // Rate limit per channel (avoid spam)
    const now = Date.now();
    const minDelay = CONFIG.CHANNEL_REACT?.minDelayMs ?? 500;
    const lastTs = channelReactLastTs.get(remoteJid) || 0;
    if (now - lastTs < minDelay) return;

    // If this channel has failed before, skip (avoid repeated errors)
    if (channelReactFailed.has(remoteJid)) return;

    // Pick random emoji
    const emojis = CONFIG.CHANNEL_REACT?.emojis || ['❤️', '🔥', '👍', '💯', '⭐', '💎', '🎉', '👏'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];

    try {
      await sock.sendMessage(remoteJid, {
        react: { text: emoji, key: msg.key }
      });
      channelReactLastTs.set(remoteJid, now);
      logger.info(`[🐳 CHANNEL REACT] Session ${sessionNumber} → ${emoji} on ${remoteJid.slice(0, 20)}...`);
    } catch (e) {
      // Fail hua — mark channel as unreactable (avoid log spam)
      channelReactFailed.add(remoteJid);
      logger.warn(`[CHANNEL REACT] ❌ Failed for ${remoteJid.slice(0, 20)}: ${e.message} (will skip future)`);
    }
  } catch (e) {
    logger.error(`[CHANNEL REACT] Error: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🎁 ROBUST WELCOME (Linked number only)
// ═══════════════════════════════════════════════════════════════════
async function resolveWelcomeImage() {
  const candidates = [
    WELCOME_IMAGE_PATH,
    LOGO_PATH,
    path.join(__dirname, 'assets', 'community.png'),
    path.join(__dirname, 'assets', 'owner.png')
  ];
  for (const p of candidates) {
    try { if (await fs.pathExists(p)) return p; } catch {}
  }
  return null;
}

async function sendWelcomeMessage(sock, number, { retries = 4 } = {}) {
  const digitsOnly = String(number).replace(/\D/g, '');
  const selfJid = `${digitsOnly}@s.whatsapp.net`;

  const imagePath = await resolveWelcomeImage();
  const caption = CONFIG.WELCOME_IMAGE_CAPTION || `⚡ *${CONFIG.BOT_NAME}* ⚡`;
  const messageText = CONFIG.WELCOME_MESSAGE || `⚡ *${CONFIG.BOT_NAME}* Online!`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`[WELCOME] Attempt ${attempt}/${retries} → ${selfJid}`);
      await sleep(2500 * attempt);

      let sent = false;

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
          logger.warn(`[WELCOME] Image fail: ${e.message}`);
        }
      }

      try {
        await sock.sendMessage(selfJid, { text: messageText });
        sent = true;
      } catch (e) {
        logger.warn(`[WELCOME] Text fail: ${e.message}`);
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
    throw new Error(`Max sessions reached (${maxSessions}). Contact admin.`);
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
    logger.warn(`[Baileys] Using fallback WA pin: ${version.join('.')}`);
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

      // 🆕 CHANNEL AUTO-REACT — har newsletter post par react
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
      logger.info(`\n✅ [SESSION OPEN] ${number} is now connected!\n`);
      sessionStatus.set(number, { status: 'connected', since: Date.now() });

      await setUser(number, {
        number,
        jid: sock.user?.id,
        name: sock.user?.name || '',
        status: 'connected'
      }).catch(() => {});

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

      if (code === 405) {
        logger.warn(`[RECONNECT] 405 client_too_old — purging session`);
        await deleteSession(number).catch(() => {});
        return;
      }

      if (code === DisconnectReason.loggedOut) {
        logger.warn(`[RECONNECT] Logged out — purging session`);
        await deleteSession(number).catch(() => {});
        await removeUser(number).catch(() => {});
        return;
      }

      if (code === 515) {
        logger.info(`[RECONNECT] 515 restart required — retry in 3s`);
        setTimeout(() => startBotForUser(number, false).catch(() => {}), 3000);
        return;
      }

      if (!hasOpenedOnce) {
        await deleteSession(number).catch(() => {});
        const pending = pendingPairings.get(number);
        if (pending) pending.reject(new Error('Pairing failed.'));
        return;
      }

      logger.info(`[RECONNECT] Disconnected (${code || 'unknown'}) — retry in 3s`);
      setTimeout(() => startBotForUser(number, false).catch(() => {}), 3000);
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
        // 🆕 Auto-cleanup unpaired session after 10 min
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