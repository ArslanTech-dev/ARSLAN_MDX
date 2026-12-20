/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  ⭐ INDEX.JS — ARSLAN MDX · Ultimate Session & Pairing Core      ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Engine     : StableBail (Qadeer Patched Baileys v1.6.0+)        ║
 * ║  ViewOnce   : Dynamic Android Identity (100% Fixed)              ║
 * ║  Welcome    : Sirf Linked Number (Self-Chat) + Retry + Flag      ║
 * ║  Banner     : Legendary Cyberpunk Terminal UI                    ║
 * ║  WA Version : [2, 3000, 1058448691] (Recommended Pin)            ║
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

const baileysLogger = pino({ level: 'silent' });
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const WELCOME_IMAGE_PATH = path.join(__dirname, 'assets', 'Welcome.png');
const LOGO_PATH = path.join(__dirname, 'assets', 'logo.png');
const WELCOME_FLAG_FILE = path.join(CONFIG.DATA_DIR, 'welcome_sent.json');

// 🔑 StableBail 1.6.0 Recommended WA Pin (purana 1056670190 → 405 error)
const FALLBACK_WA_VERSION = [2, 3000, 1058448691];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ═══════════════════════════════════════════════════════════════════
// 🎨 LEGENDARY CYBERPUNK BANNER
// ═══════════════════════════════════════════════════════════════════
function displayBanner() {
  const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    cyan: '\x1b[36m',
    purple: '\x1b[35m',
    magenta: '\x1b[95m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    blue: '\x1b[34m',
    white: '\x1b[37m'
  };

  const mem = process.memoryUsage();
  const rssMB = (mem.rss / 1024 / 1024).toFixed(1);
  const heapMB = (mem.heapUsed / 1024 / 1024).toFixed(1);
  const totalMemGB = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
  const cpuModel = os.cpus()[0]?.model?.trim().slice(0, 38) || 'Unknown CPU';
  const cores = os.cpus().length;
  const uptimeHours = (os.uptime() / 3600).toFixed(1);

  const banner = `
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
${c.purple}${c.bold}██${c.reset}          ${c.dim}Build 2.0.0 · StableBail Engine · Ultra Edition${c.reset}         ${c.purple}${c.bold}██${c.reset}
${c.purple}${c.bold}██████████████████████████████████████████████████████████████████████${c.reset}

${c.cyan}╔══════════════════════════════════════════════════════════════════════╗${c.reset}
${c.cyan}║${c.reset} ${c.green}● SYSTEM KERNEL${c.reset}                                                    ${c.cyan}║${c.reset}
${c.cyan}╠══════════════════════════════════════════════════════════════════════╣${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ ENGINE     ${c.reset}: ${c.white}StableBail (Qadeer Patched)${c.reset}                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ NODE.JS    ${c.reset}: ${c.white}${process.version}${c.reset}                                        ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ PLATFORM   ${c.reset}: ${c.white}${os.platform()} ${os.arch()}${c.reset}                                      ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ CPU        ${c.reset}: ${c.white}${cpuModel} (${cores}c)${c.reset}            ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ RAM        ${c.reset}: ${c.white}${rssMB} MB Bot · ${heapMB} MB Heap · ${totalMemGB} GB Total${c.reset}   ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ HOST UP    ${c.reset}: ${c.white}${uptimeHours} hours${c.reset}                                      ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ WA PIN     ${c.reset}: ${c.white}${FALLBACK_WA_VERSION.join('.')}${c.reset}                               ${c.cyan}║${c.reset}
${c.cyan}║${c.reset} ${c.yellow}▸ STATUS     ${c.reset}: ${c.green}${c.bold}ONLINE & OPERATIONAL${c.reset}                          ${c.cyan}║${c.reset}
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
${c.magenta}╚══════════════════════════════════════════════════════════════════════╝${c.reset}

${c.yellow}  ─── ${c.bold}ARSLAN TECH${c.reset}${c.yellow} ─── ${c.dim}Engineered to perfection${c.reset}${c.yellow} ───${c.reset}
${c.purple}  ${c.bold}💖 Dedicated to: Brown Hair Wali (Saba — My Everything)${c.reset}
${c.purple}  ${c.bold}🖤 © 2026 ARSLAN MDX · All Systems Armed${c.reset}

`;

  console.log(banner);
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 WELCOME FLAG PERSISTENCE
// ═══════════════════════════════════════════════════════════════════
function readWelcomeFlags() {
  try {
    if (fs.existsSync(WELCOME_FLAG_FILE)) {
      return fs.readJsonSync(WELCOME_FLAG_FILE) || {};
    }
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
  const flags = readWelcomeFlags();
  return flags[number] === true;
}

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
      if (typeof Browsers.androidPhone === 'function') {
        return Browsers.androidPhone('Chrome');
      }
      if (typeof Browsers.android === 'function') {
        return Browsers.android('13');
      }
      return ['Android', 'Chrome', '13.0'];
    }
    if (typeof Browsers.macOS === 'function') {
      return Browsers.macOS('Safari');
    }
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
  logger.info(`[BOOT] Starting ${CONFIG.BOT_NAME} Core...`);
  await sleep(300);
  await ensureSessionRoot();
  logger.info(`[BOOT] Storage mounted: ${CONFIG.SESSION_DIR}`);
  await sleep(300);

  const storedSessions = await listStoredSessions();
  if (storedSessions.length > 0) {
    logger.info(`🔄 Found ${storedSessions.length} saved session(s). Auto-reconnecting...`);
    for (const number of storedSessions) {
      startBotForUser(number, false).catch((err) => {
        logger.error(`[Auto-Connect] Failed for ${number}: ${err.message}`);
      });
      await sleep(1500);
    }
  } else {
    logger.warn(`⏳ No saved sessions. Waiting for new pairing...`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📢 CHANNEL AUTO-FOLLOW
// ═══════════════════════════════════════════════════════════════════
async function followChannel(sock, url) {
  try {
    const code = String(url).match(/\/channel\/([A-Za-z0-9]+)/)?.[1];
    if (!code) return false;
    const meta = await sock.newsletterMetadata('invite', code);
    if (!meta?.id) return false;
    await sock.newsletterFollow(meta.id);
    logger.info(`✅ Channel Followed: ${meta.name || meta.id}`);
    return true;
  } catch (err) {
    logger.warn(`Channel follow failed: ${err.message}`);
    return false;
  }
}

async function followAllChannels(sock) {
  for (const url of CONFIG.FOLLOW_CHANNELS || []) {
    await followChannel(sock, url);
    await sleep(1500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🎁 ROBUST WELCOME (SIRF LINKED NUMBER / SELF-CHAT)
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
  const selfJid = `${digitsOnly}@s.whatsapp.net`; // 🔑 Sirf linked number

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

  const { state, saveCreds } = await useMultiFileAuthState(getSessionPath(number));

  // 🔑 WA Version: Latest fetch, StableBail recommended fallback pin
  let version;
  try {
    const wa = await fetchLatestWaWebVersion();
    version = wa.version;
    logger.info(`[Baileys] WA v${version.join('.')}, isLatest: ${wa.isLatest}`);
  } catch {
    version = FALLBACK_WA_VERSION;
    logger.warn(`[Baileys] Using StableBail recommended pin: ${version.join('.')}`);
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
    // 🔑 Dynamic Identity (ViewOnce 100% Fix)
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
    logger.info(`[Pairing] Server is ready for pairing code.`);
    pairingReady = true;
  });

  sock.ev.on('messages.upsert', async (m) => {
    for (const msg of m.messages) {
      if (!msg.message) continue;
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

      // 🔑 Welcome sirf linked number par, flag check ke sath
      const digits = String(number).replace(/\D/g, '');
      if (!welcomeInProgress && (isNew || !hasWelcomed(digits))) {
        welcomeInProgress = true;
        sendWelcomeMessage(sock, digits)
          .catch((err) => logger.error(`[WELCOME] ${err.message}`))
          .finally(() => { welcomeInProgress = false; });
      }

      // Channels follow
      followAllChannels(sock).catch(() => {});
    }

    // ─── SESSION CLOSE ───
    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      activeSessions.delete(number);
      sessionStatus.delete(number);

      if (code === 405) {
        logger.warn(`[RECONNECT] 405 client_too_old — session purged`);
        await deleteSession(number).catch(() => {});
        return;
      }

      if (code === DisconnectReason.loggedOut) {
        logger.warn(`[RECONNECT] Logged out — session purged`);
        await deleteSession(number).catch(() => {});
        await removeUser(number).catch(() => {});
        return;
      }

      if (code === 515) {
        logger.info(`[RECONNECT] 515 restart required — reconnecting in 3s`);
        setTimeout(() => {
          startBotForUser(number, false).catch(() => {});
        }, 3000);
        return;
      }

      if (!hasOpenedOnce) {
        await deleteSession(number).catch(() => {});
        const pending = pendingPairings.get(number);
        if (pending) pending.reject(new Error('Pairing failed.'));
        return;
      }

      logger.info(`[RECONNECT] Disconnected (${code || 'unknown'}) — retry in 3s`);
      setTimeout(() => {
        startBotForUser(number, false).catch(() => {});
      }, 3000);
    }
  });

  return sock;
}

// ═══════════════════════════════════════════════════════════════════
// 🔐 PAIRING CODE CREATION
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

    startBotForUser(number, true).catch((err) => {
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