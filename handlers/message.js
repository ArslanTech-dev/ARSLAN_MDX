/**
 * ═══════════════════════════════════════════════════════════════════
 * 🧩 MESSAGE.JS — ARSLAN MDX (Ultimate v11.2 — ViewOnce Fixed)
 * ═══════════════════════════════════════════════════════════════════
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  downloadMediaMessage,
  downloadContentFromMessage,
  normalizeMessageContent
} from '@whiskeysockets/baileys';
import { CONFIG } from '../config.js';
import { extractText, isGroup, isOwner, getSender, nowTime } from '../utils/helper.js';
import { getGroupSettings, readDb } from '../utils/database.js';
import { isPayloadBugged } from '../utils/antibugEngine.js';
import { isSpamming } from '../utils/antispamEngine.js';
import {
  digits, isLidJid, getBotIdentity, isBotJid, participantIds, findParticipant,
  collectSenderIds, getGroupMeta, getCachedMeta, invalidateGroupMeta,
  isBotAdminIn, isUserAdmin, autoMentions, bestMentionJid
} from '../utils/groupHelper.js';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_DIR = path.join(__dirname, '..', 'plugins');
const AGENT_DIR = path.join(__dirname, '..', 'agents');
const MAX_MSG_AGE_SEC = 120;

// ─── REGISTRY ───
export const plugins = new Map();
export const aliases = new Map();
export const activeAgents = new Map();
const noPrefixPlugins = [];
let loaded = false;

// ─── CACHE SYSTEMS ───
export const viewOnceCache = new Map();
export const statusCache = [];
const messageCache = new Map();
const handledCalls = new Set();
const linkWarns = new Map();

// ─── HELPERS ───
const toNum = (t) =>
  t && typeof t === 'object' && typeof t.toNumber === 'function' ? t.toNumber() : Number(t);

const asPnJid = (v) =>
  v ? (String(v).includes('@') ? String(v) : `${digits(v)}@s.whatsapp.net`) : null;

function withMentions(from, content) {
  if (!content || typeof content !== 'object') return content;
  const t =
    typeof content.text === 'string' ? content.text :
    typeof content.caption === 'string' ? content.caption : null;
  if (!t || !/@\d{5,20}/.test(t)) return content;

  const have = Array.isArray(content.mentions) ? [...content.mentions] : [];
  const haveDigits = new Set(have.map(digits));
  const auto = autoMentions(t, isGroup(from) ? getCachedMeta(from) : null)
    .filter((j) => !haveDigits.has(digits(j)));

  for (const m of t.matchAll(/@(\d{5,20})/g)) {
    const num = m[1];
    if (!haveDigits.has(num)) {
      auto.push(`${num}@s.whatsapp.net`);
      haveDigits.add(num);
    }
  }
  const merged = [...have, ...auto];
  return merged.length ? { ...content, mentions: [...new Set(merged)] } : content;
}

// Recursive unwrap for viewOnce/ephemeral
function deepUnwrap(content) {
  if (!content) return null;
  let current = normalizeMessageContent(content) || content;
  const loop = (c) => {
    if (!c) return c;
    if (c.viewOnceMessage?.message) return loop(c.viewOnceMessage.message);
    if (c.viewOnceMessageV2?.message) return loop(c.viewOnceMessageV2.message);
    if (c.viewOnceMessageV2Extension?.message) return loop(c.viewOnceMessageV2Extension.message);
    if (c.ephemeralMessage?.message) return loop(c.ephemeralMessage.message);
    if (c.documentWithCaptionMessage?.message) return loop(c.documentWithCaptionMessage.message);
    return c;
  };
  return loop(current);
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 VIEW-ONCE AUTO CACHE (Incoming media save)
// ═══════════════════════════════════════════════════════════════════
async function cacheViewOnceMessage(sock, msg) {
  try {
    const inner = deepUnwrap(msg.message);
    if (!inner) return;

    const type = Object.keys(inner)[0];
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return;

    const fakeMsg = { key: msg.key, message: inner };

    const buffer = await downloadMediaMessage(
      fakeMsg,
      'buffer',
      {},
      {
        logger,
        reuploadRequest: sock.updateMediaMessage
      }
    );

    if (buffer && buffer.length > 0) {
      const kind = type.replace('Message', ''); // image/video/audio
      viewOnceCache.set(msg.key.id, {
        kind,
        buffer,
        mimetype: inner[type]?.mimetype || (kind === 'image' ? 'image/jpeg' : 'video/mp4')
      });

      setTimeout(() => viewOnceCache.delete(msg.key.id), 60 * 60 * 1000); // 1 hour
      logger.info(`[CACHE] ViewOnce saved: ${msg.key.id} (${kind})`);
    }
  } catch (e) {
    logger.warn(`[CACHE] Failed to cache ViewOnce: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔄 LOAD PLUGINS & AGENTS
// ═══════════════════════════════════════════════════════════════════
export async function loadPlugins() {
  if (loaded) return;
  const folders = [PLUGIN_DIR, AGENT_DIR];
  let count = 0;

  for (const dir of folders) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));

    for (const file of files) {
      try {
        const mod = await import(`file://${path.join(dir, file)}`);
        const candidates = [mod.default, ...Object.values(mod)]
          .filter((v) => v && v.run && v.name);

        for (const p of candidates) {
          plugins.set(p.name.toLowerCase(), p);
          if (Array.isArray(p.aliases)) {
            for (const a of p.aliases) aliases.set(a.toLowerCase(), p.name.toLowerCase());
          }
          if (p.noPrefix && Array.isArray(p.triggers) && !noPrefixPlugins.includes(p)) {
            noPrefixPlugins.push(p);
          }
          count++;
        }
      } catch (err) {
        logger.error(`Failed to load (${file}): ${err.message}`);
      }
    }
  }
  loaded = true;
  logger.info(`[PLUGINS & AGENTS] Loaded: ${count} | NoPrefix: ${noPrefixPlugins.length}`);
}

// ═══════════════════════════════════════════════════════════════════
// 🔗 ANTILINK
// ═══════════════════════════════════════════════════════════════════
const LINK_PATTERNS = [
  /(?:https?|ftp):\/\/\S+/i,
  /\bwww\.[^\s]+/i,
  /\b(?:chat\.whatsapp\.com|wa\.me|whatsapp\.com\/channel|t\.me|telegram\.me|discord\.gg|discord\.com\/invite|youtu\.be|instagram\.com|facebook\.com|fb\.com|tiktok\.com|bit\.ly|tinyurl\.com)\/?\S*/i
];

const hasLink = (text) => !!text && LINK_PATTERNS.some((re) => re.test(text));

function extractAllText(msg) {
  const parts = [extractText(msg)];
  try {
    const c = msg.message || {};
    parts.push(
      c.extendedTextMessage?.matchedText,
      c.documentMessage?.caption,
      c.documentWithCaptionMessage?.message?.documentMessage?.caption
    );
  } catch {}
  return [...new Set(parts.filter(Boolean))].join('\n');
}

async function handleAntilink(sock, msg, from, sender, senderIds) {
  try {
    const settings = await getGroupSettings(from);
    if (!settings.antilink) return false;
    if (!hasLink(extractAllText(msg))) return false;
    if (await isUserAdmin(sock, from, senderIds)) return false;
    if (!(await isBotAdminIn(sock, from))) return false;

    await sock.sendMessage(from, { delete: msg.key });

    const action = settings.antilink_action || 'warn';
    const tag = `@${digits(sender)}`;
    const footer = `> 💫 _POWERED BY ARSLAN MD_ 💫`;

    if (action === 'kick') {
      await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
      await sock.sendMessage(from, {
        text: `> 🔗 *ANTI-LINK*\n> ────────────────\n> 👤 *User:* ${tag}\n> 🚫 Link detected. User removed.\n> ────────────────\n${footer}`,
        mentions: [sender]
      });
    } else if (action === 'warn') {
      const key = `${from}|${digits(sender)}`;
      const now = Date.now();
      const entry = linkWarns.get(key);
      const count = entry && now - entry.ts < 60 * 60 * 1000 ? entry.count + 1 : 1;
      linkWarns.set(key, { count, ts: now });

      if (linkWarns.size > 1000) linkWarns.delete(linkWarns.keys().next().value);

      if (count >= 3) {
        linkWarns.delete(key);
        await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
        await sock.sendMessage(from, {
          text: `> 🔗 *ANTI-LINK: KICKED*\n> 👤 *User:* ${tag}\n> 🚫 3/3 warnings reached.\n\n${footer}`,
          mentions: [sender]
        });
      } else {
        await sock.sendMessage(from, {
          text: `> ⚠️ *ANTI-LINK WARNING*\n> 👤 *User:* ${tag}\n> ⚠️ *Warning:* ${count}/3\n> 🚫 Links allowed nahi hain.\n\n${footer}`,
          mentions: [sender]
        });
      }
    }
    return true;
  } catch (err) {
    logger.error(`[AntiLink] ${err.message}`);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🗑️ ANTI-DELETE
// ═══════════════════════════════════════════════════════════════════
const CACHE_MAX_MSGS = 1500;
const MEDIA_KINDS = [
  ['imageMessage', 'image'],
  ['videoMessage', 'video'],
  ['audioMessage', 'audio'],
  ['stickerMessage', 'sticker'],
  ['documentMessage', 'document']
];

function pickMedia(content) {
  for (const [key, type] of MEDIA_KINDS) {
    if (content?.[key]) return { type, node: content[key] };
  }
  return null;
}

async function downloadNode(sock, node, type, msgKey) {
  const fakeMsg = { key: msgKey, message: { [`${type}Message`]: node } };
  return await downloadMediaMessage(
    fakeMsg,
    'buffer',
    {},
    { logger, reuploadRequest: sock.updateMediaMessage }
  );
}

function cacheForAntiDelete(msg, from, sender, senderPn) {
  const id = msg.key.id;
  if (!id) return;
  messageCache.set(id, {
    msg,
    from,
    sender,
    senderPn,
    pushName: msg.pushName || '',
    ts: Date.now(),
    handled: false
  });
  if (messageCache.size > CACHE_MAX_MSGS) {
    messageCache.delete(messageCache.keys().next().value);
  }
}

async function handleAntidelete(sock, updates) {
  try {
    const db = await readDb();
    if (!db.global_settings?.antiDelete) return;

    const identity = getBotIdentity(sock);
    const inbox = identity.pnJid || identity.lidJid;
    if (!inbox) return;

    for (const u of updates) {
      const st = u.update?.messageStubType;
      const isDeleted =
        u.update?.message === null ||
        st === 1 ||
        st === 'REVOKE' ||
        u.update?.messageStubParameters?.[0] === 'Message deleted';
      if (!isDeleted || !u.key?.id) continue;

      if (u.key.fromMe === true) {
        messageCache.delete(u.key.id);
        continue;
      }

      const entry = messageCache.get(u.key.id);
      if (!entry || entry.handled) continue;
      entry.handled = true;

      const { msg: original, from, sender, senderPn, pushName } = entry;
      if (
        original.key.fromMe ||
        isBotJid(sock, sender) ||
        digits(sender) === digits(CONFIG.OWNER_NUMBER)
      ) {
        messageCache.delete(u.key.id);
        continue;
      }

      let chatLabel = 'Direct Message';
      if (isGroup(from)) {
        const meta = getCachedMeta(from) || (await getGroupMeta(sock, from));
        chatLabel = `Group: ${meta?.subject || 'Unknown'}`;
      }

      const mentionJid = bestMentionJid(senderPn, sender);
      const content = original.message || {};
      const spec = pickMedia(content);
      const typeLabel = spec ? spec.type.toUpperCase() : 'TEXT';

      const header =
        `> 🛡️ *ANTI-DELETE TRIGGERED*\n` +
        `> ────────────────\n` +
        `> 👤 *Sender:* @${digits(mentionJid)}${pushName ? ` (${pushName})` : ''}\n` +
        `> 📍 *Chat:* ${chatLabel}\n` +
        `> 🗂️ *Type:* ${typeLabel}\n` +
        `> 🕒 *Time:* ${nowTime()}\n\n` +
        `> 💫 _POWERED BY ARSLAN MD_ 💫`;

      try {
        if (spec) {
          const buffer = await downloadNode(sock, spec.node, spec.type, original.key);
          if (!buffer || !buffer.length) throw new Error('Empty buffer');

          if (spec.type === 'image') {
            await sock.sendMessage(inbox, { image: buffer, caption: header, mentions: [mentionJid] });
          } else if (spec.type === 'video') {
            await sock.sendMessage(inbox, { video: buffer, caption: header, mimetype: spec.node.mimetype, mentions: [mentionJid] });
          } else if (spec.type === 'document') {
            await sock.sendMessage(inbox, {
              document: buffer,
              mimetype: spec.node.mimetype || 'application/octet-stream',
              fileName: spec.node.fileName || 'file',
              caption: header,
              mentions: [mentionJid]
            });
          } else if (spec.type === 'audio') {
            await sock.sendMessage(inbox, { text: header, mentions: [mentionJid] });
            await sock.sendMessage(inbox, {
              audio: buffer,
              mimetype: spec.node.mimetype || 'audio/mp4',
              ptt: !!spec.node.ptt
            });
          } else if (spec.type === 'sticker') {
            await sock.sendMessage(inbox, { sticker: buffer });
            await sock.sendMessage(inbox, { text: header, mentions: [mentionJid] });
          }
        } else {
          const text = extractAllText(original);
          await sock.sendMessage(inbox, {
            text: text
              ? `${header}\n\n> 📝 *Message:*\n> ${text}`
              : `${header}\n\n> ℹ️ _Media type not supported._`,
            mentions: [mentionJid]
          });
        }
      } catch (e) {
        logger.error(`[AntiDelete] Recovery failed: ${e.message}`);
        await sock.sendMessage(inbox, {
          text: `${header}\n\n> ⚠️ *Media expired or unavailable.*`,
          mentions: [mentionJid]
        }).catch(() => {});
      }

      messageCache.delete(u.key.id);
    }
  } catch (err) {
    logger.error(`[AntiDelete] ${err.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 📵 ANTI-CALL
// ═══════════════════════════════════════════════════════════════════
async function handleAntiCall(sock, calls) {
  try {
    const db = await readDb();
    if (!db.global_settings?.antiCall) return;

    const ownerDigits = digits(CONFIG.OWNER_NUMBER);

    for (const call of calls) {
      if (call.status !== 'offer') continue;
      if (!call.id || handledCalls.has(call.id)) continue;

      handledCalls.add(call.id);
      if (handledCalls.size > 200) handledCalls.delete(handledCalls.values().next().value);

      const ids = [call.from, call.callerPn, call.chatId].map(digits).filter(Boolean);
      if (ids.some((d) => d === ownerDigits) || ids.some((d) => getBotIdentity(sock).ids.has(d))) continue;

      try {
        await sock.rejectCall(call.id, call.from);
      } catch {
        continue;
      }

      if (call.isGroup) continue;

      const kind = call.isVideo ? 'Video Call' : 'Voice Call';
      const callMsg =
        `> 📵 *ANTI-CALL SYSTEM*\n` +
        `> ────────────────\n` +
        `> ⛔ *Status:* ${kind} Auto-Rejected\n` +
        `> 💬 *Reason:* Security Protocol\n` +
        `> 🕒 *Time:* ${nowTime()}\n\n` +
        `> 👉 _Please send a text message instead._\n\n` +
        `> 💫 _POWERED BY ARSLAN MD_ 💫`;

      await sock.sendMessage(asPnJid(call.callerPn) || call.from, { text: callMsg }).catch(() => {});
    }
  } catch (err) {
    logger.error(`[AntiCall] ${err.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 👋 WELCOME / GOODBYE (Works even if bot is not admin)
// ═══════════════════════════════════════════════════════════════════
function normalizeParticipants(list) {
  return (list || []).map((p) => {
    if (typeof p === 'string') return { id: p, pn: p.endsWith('@s.whatsapp.net') ? p : null };
    const id = p.id || p.lid || p.phoneNumber;
    const pn = p.phoneNumber
      ? asPnJid(p.phoneNumber)
      : String(id).endsWith('@s.whatsapp.net') ? id : null;
    return { id, pn };
  }).filter((p) => p.id);
}

async function getProfilePic(sock, jid) {
  try {
    return await Promise.race([
      sock.profilePictureUrl(jid, 'image'),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
    ]);
  } catch {
    return null;
  }
}

async function handleGroupParticipants(sock, update) {
  const { id, participants, action, author, authorPn } = update || {};
  try {
    invalidateGroupMeta(id);
    if (action !== 'add' && action !== 'remove') return;

    const settings = await getGroupSettings(id);
    if (action === 'add' && !settings.welcome) return;
    if (action === 'remove' && !settings.goodbye) return;

    const list = normalizeParticipants(participants);
    if (!list.length) return;

    const meta = await getGroupMeta(sock, id, { fresh: true });
    const subject = meta?.subject || 'this group';
    const count = meta?.participants?.length;
    const identity = getBotIdentity(sock);

    for (const p of list) {
      if (identity.ids.has(digits(p.id)) || (p.pn && identity.ids.has(digits(p.pn)))) continue;

      const mentionJid = bestMentionJid(p.pn, p.id);
      const tag = `@${digits(mentionJid)}`;

      if (action === 'add') {
        const caption =
          `┌─❍「 💚 *WELCOME* 」❍─┐\n` +
          `│ 👋 *Hey* ${tag},\n` +
          `│ 🎉 Welcome to *${subject}*!\n` +
          (count ? `│ 👥 *Members:* ${count}\n` : '') +
          `└───────────────────────┘\n\n` +
          `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        try {
          const pic = await getProfilePic(sock, p.pn || p.id);
          if (pic) {
            await sock.sendMessage(id, { image: { url: pic }, caption, mentions: [mentionJid] });
          } else {
            await sock.sendMessage(id, { text: caption, mentions: [mentionJid] });
          }
        } catch {
          await sock.sendMessage(id, { text: caption, mentions: [mentionJid] }).catch(() => {});
        }
      } else {
        const remover = author && digits(author) !== digits(p.id) && digits(author) !== digits(p.pn);
        const byJid = remover ? bestMentionJid(authorPn ? asPnJid(authorPn) : null, author) : null;
        const mentions = byJid ? [mentionJid, byJid] : [mentionJid];

        const caption =
          `┌─❍「 💔 *GOODBYE* 」❍─┐\n` +
          (remover
            ? `│ 🛑 ${tag} was removed.\n│ 👑 *By:* @${digits(byJid)}\n`
            : `│ 👋 ${tag} has left.\n`) +
          `│ 🥀 *Group:* ${subject}\n` +
          (count ? `│ 👥 *Members:* ${count}\n` : '') +
          `└───────────────────────┘\n\n` +
          `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        await sock.sendMessage(id, { text: caption, mentions }).catch(() => {});
      }
    }
  } catch (err) {
    logger.error(`[GroupUpdate] ${err.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🆕 NO-PREFIX HELPERS
// ═══════════════════════════════════════════════════════════════════
const normalizeTrigger = (s) =>
  String(s || '').normalize('NFC').replace(/[\uFE0E\uFE0F]/g, '').trim().toLowerCase();

function findNoPrefixPlugin(text) {
  if (!text || !noPrefixPlugins.length) return null;
  const norm = normalizeTrigger(text);
  for (const p of noPrefixPlugins) {
    const triggers = Array.isArray(p.triggers) ? p.triggers : [];
    if (triggers.some((t) => normalizeTrigger(t) === norm)) return p;
  }
  return null;
}

function hasReply(msg) {
  const m = msg?.message || {};
  const info =
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.audioMessage?.contextInfo ||
    m.documentMessage?.contextInfo ||
    m.stickerMessage?.contextInfo;
  return !!info?.quotedMessage;
}

// ═══════════════════════════════════════════════════════════════════
// 🧱 CONTEXT BUILDER
// ═══════════════════════════════════════════════════════════════════
function buildCtx({
  sock, msg, from, sender, senderPn, senderIds,
  group, owner, args, text, command, prefix, sessionNumber, identity
}) {
  return {
    sock,
    msg,
    from,
    sender,
    isGroup: group,
    isOwner: owner,
    args,
    text,
    command,
    prefix,
    sessionNumber,
    botNumber: identity.pn,
    botLid: identity.lid,
    botJid: identity.pnJid,
    botIds: [...identity.ids],
    isBot: (jid) => identity.ids.has(digits(jid)),
    senderPn,
    senderIds: [...senderIds],
    getMeta: (fresh = false) =>
      group ? getGroupMeta(sock, from, { fresh }) : Promise.resolve(null),
    isSenderAdmin: () =>
      group ? isUserAdmin(sock, from, senderIds) : Promise.resolve(false),
    isBotAdmin: () =>
      group ? isBotAdminIn(sock, from) : Promise.resolve(false),
    reply: (t, opts = {}) =>
      sock.sendMessage(from, withMentions(from, { text: t, ...opts }), { quoted: msg }),
    react: (emoji) =>
      sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {}),
    send: (content, opts = {}) =>
      sock.sendMessage(from, withMentions(from, content), { quoted: msg, ...opts })
  };
}

// ═══════════════════════════════════════════════════════════════════
// 📩 MAIN MESSAGE HANDLER
// ═══════════════════════════════════════════════════════════════════
export async function handleMessage(sock, rawMsg, sessionNumber) {
  try {
    await loadPlugins();
    if (!rawMsg?.message) return;

    const inner = normalizeMessageContent(rawMsg.message) || rawMsg.message;
    const msg = inner === rawMsg.message ? rawMsg : { ...rawMsg, message: inner };
    const from = msg.key.remoteJid;

    // ═══════════════════════════════════════════════════════════════
    // 1. STATUS SAVE (Like / Reply)
    // ═══════════════════════════════════════════════════════════════
    const contentMsg = msg.message || {};
    const reactionMsg = contentMsg.reactionMessage;
    const ctxInfo =
      contentMsg.extendedTextMessage?.contextInfo ||
      contentMsg.imageMessage?.contextInfo ||
      contentMsg.videoMessage?.contextInfo ||
      contentMsg.audioMessage?.contextInfo ||
      contentMsg.stickerMessage?.contextInfo;

    const statusIdToCheck = reactionMsg?.key?.id || ctxInfo?.stanzaId;
    if (statusIdToCheck) {
      const cached = statusCache.find((s) => s.id === statusIdToCheck);
      if (cached) {
        try {
          const buffer = await downloadMediaMessage(
            cached.msg,
            'buffer',
            {},
            { logger, reuploadRequest: sock.updateMediaMessage }
          );
          if (buffer) {
            const ownerJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
            const caption = `POWERED by ARSLAN MD🖤`;
            if (cached.type === 'imageMessage') {
              await sock.sendMessage(ownerJid, { image: buffer, caption });
            } else if (cached.type === 'videoMessage') {
              await sock.sendMessage(ownerJid, { video: buffer, caption });
            } else if (cached.type === 'audioMessage') {
              await sock.sendMessage(ownerJid, {
                audio: buffer,
                mimetype: 'audio/ogg; codecs=opus',
                ptt: true
              });
            }
            if (from !== 'status@broadcast') {
              await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
            }
          }
        } catch (e) {
          logger.error(`[STATUS SAVE ERR] ${e.message}`);
        }
        return;
      }
    }

    // ═══════════════════════════════════════════════════════════════
    // 2. INCOMING STATUS HANDLER
    // ═══════════════════════════════════════════════════════════════
    if (from === 'status@broadcast') {
      if (msg.message) {
        const innerMsg = deepUnwrap(msg.message) || msg.message;
        const type = Object.keys(innerMsg)[0];
        if (['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
          statusCache.unshift({
            id: msg.key.id,
            sender: msg.key.participant || msg.participant,
            pushName: msg.pushName || 'Unknown',
            msg: { key: msg.key, message: innerMsg },
            type,
            timestamp: Date.now()
          });
          if (statusCache.length > 30) statusCache.pop();

          try {
            const db = await readDb();
            if (db.global_settings?.autoStatus === true) {
              const buffer = await downloadMediaMessage(
                msg,
                'buffer',
                {},
                { logger, reuploadRequest: sock.updateMediaMessage }
              );
              if (buffer) {
                const ownerJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
                const caption = `POWERED by ARSLAN MD🖤`;
                if (type === 'imageMessage') {
                  await sock.sendMessage(ownerJid, { image: buffer, caption });
                } else if (type === 'videoMessage') {
                  await sock.sendMessage(ownerJid, { video: buffer, caption });
                }
              }
            }
          } catch (e) {
            logger.error(`[AUTO STATUS ERR] ${e.message}`);
          }
        }
      }
      return;
    }

    // ═══════════════════════════════════════════════════════════════
    // 3. VIEW-ONCE AUTO CACHE (Background download)
    // ═══════════════════════════════════════════════════════════════
    if (
      rawMsg.message?.viewOnceMessage ||
      rawMsg.message?.viewOnceMessageV2 ||
      rawMsg.message?.viewOnceMessageV2Extension ||
      rawMsg.message?.ephemeralMessage?.message?.viewOnceMessage ||
      rawMsg.message?.ephemeralMessage?.message?.viewOnceMessageV2
    ) {
      cacheViewOnceMessage(sock, rawMsg); // fire & forget
    }

    const proto = inner.protocolMessage;
    if (proto) {
      if ((proto.type === 0 || proto.type === 'REVOKE') && proto.key?.id) {
        await handleAntidelete(sock, [{ key: proto.key, update: { message: null } }]);
      }
      return;
    }

    if (!from || from.endsWith('@newsletter')) return;

    const ts = toNum(msg.messageTimestamp);
    if (ts && Date.now() / 1000 - ts > MAX_MSG_AGE_SEC) return;

    const group = isGroup(from);
    const text = extractText(msg);
    const prefix = CONFIG.PREFIX;

    const identity = getBotIdentity(sock);
    const botJid = identity.pnJid || identity.lidJid;
    const sender = msg.key.fromMe ? botJid : getSender(msg);

    if (isPayloadBugged(text)) return;

    const senderIds = collectSenderIds(msg, sender);
    if (msg.key.fromMe) {
      for (const d of identity.ids) senderIds.add(d);
    }

    const altPn = [msg.key.participantAlt, msg.key.remoteJidAlt]
      .find((j) => String(j || '').endsWith('@s.whatsapp.net'));
    const senderPn = msg.key.fromMe
      ? identity.pnJid
      : (String(sender).endsWith('@s.whatsapp.net') ? sender : altPn || null);

    const ownerDigits = digits(CONFIG.OWNER_NUMBER);
    const ownerNow = () =>
      msg.key.fromMe === true ||
      isOwner(sender) ||
      [...senderIds].some((d) => d === ownerDigits || identity.ids.has(d));
    let owner = ownerNow();

    const noPrefixPlugin = findNoPrefixPlugin(text);
    const commandLike = text.startsWith(prefix) || !!noPrefixPlugin;

    if (!owner && group && commandLike && isLidJid(sender)) {
      const meta = getCachedMeta(from) || (await getGroupMeta(sock, from));
      const p = meta ? findParticipant(meta, senderIds) : null;
      if (p) for (const d of participantIds(p)) senderIds.add(d);
      owner = ownerNow();
    }

    if (!owner) {
      const spamCheck = await isSpamming(sender);
      if (spamCheck.spam) return;
    }

    try {
      const db = await readDb();
      if (db.global_settings?.antiDelete && !msg.key.fromMe) {
        cacheForAntiDelete(msg, from, sender, senderPn);
      }
    } catch {}

    // ═══════════════════════════════════════════════════════════════
    // 4. NO-PREFIX PLUGIN (ViewOnce2 etc. — Owner Only enforced)
    // ═══════════════════════════════════════════════════════════════
    if (noPrefixPlugin) {
      // Agar plugin ownerOnly hai aur user owner nahi → silently ignore
      if (noPrefixPlugin.ownerOnly && !owner) return;

      if (hasReply(msg)) {
        const ctx = buildCtx({
          sock, msg, from, sender, senderPn, senderIds,
          group, owner, args: [], text, command: noPrefixPlugin.name,
          prefix, sessionNumber, identity
        });
        if (noPrefixPlugin.markRead) {
          try { await sock.readMessages([msg.key]); } catch {}
        }
        try {
          await noPrefixPlugin.run(ctx);
        } catch (err) {
          logger.error(`[NoPrefix] ${err.message}`);
        }
        return;
      }
    }

    // Bot ke apne non-command messages skip
    if (msg.key.fromMe) {
      if (!text || !text.startsWith(prefix)) return;
    }

    // Anti-badwords + Anti-link
    if (group && !owner && !msg.key.fromMe) {
      try {
        const { handleAntiBadwords } = await import('../plugins/antibadwords.js');
        if (text && (await handleAntiBadwords(sock, msg, from, sender, text))) return;
      } catch {}
      if (await handleAntilink(sock, msg, from, sender, senderIds)) return;
    }

    if (!text) return;

    // ═══════════════════════════════════════════════════════════════
    // 5. NON-PREFIX → Agents / Chatbot
    // ═══════════════════════════════════════════════════════════════
    if (!text.startsWith(prefix)) {
      const baseCtx = buildCtx({
        sock, msg, from, sender, senderPn, senderIds,
        group, owner, args: [], text, command: 'agent',
        prefix, sessionNumber, identity
      });
      const currentAgent = activeAgents.get(from);

      if (currentAgent === 'arslan') {
        try {
          const { handleAgentMessage } = await import('../agents/arslan_agent.js');
          if (await handleAgentMessage(baseCtx, text)) return;
        } catch (err) {
          if (!err.message.includes('Cannot find module')) {
            logger.warn(`[ARSLAN AGENT ERR] ${err.message}`);
          }
        }
      }

      if (currentAgent === 'saba') {
        try {
          const { handleSabaAgentMessage } = await import('../agents/saba_agent.js');
          if (await handleSabaAgentMessage(baseCtx, text)) return;
        } catch (err) {
          if (!err.message.includes('Cannot find module')) {
            logger.warn(`[SABA AGENT ERR] ${err.message}`);
          }
        }
      }

      try {
        const { handleChatbotResponse } = await import('../plugins/chatbot.js');
        handleChatbotResponse(sock, msg, from, text, sessionNumber)
          .catch((err) => logger.error(`[CHATBOT] Error: ${err.message}`));
      } catch {}
      return;
    }

    // ═══════════════════════════════════════════════════════════════
    // 6. PREFIX COMMANDS
    // ═══════════════════════════════════════════════════════════════
    const parts = text.slice(prefix.length).trim().split(/\s+/);
    const cmdRaw = (parts[0] || '').toLowerCase();
    const args = parts.slice(1);

    let plugin = plugins.get(cmdRaw);
    if (!plugin && aliases.has(cmdRaw)) plugin = plugins.get(aliases.get(cmdRaw));
    if (!plugin) return;

    if (plugin.ownerOnly && !owner) return;
    if (plugin.groupOnly && !group) return;
    if (plugin.privateOnly && group) return;

    const ctx = buildCtx({
      sock, msg, from, sender, senderPn, senderIds,
      group, owner, args, text, command: plugin.name,
      prefix, sessionNumber, identity
    });

    try { await sock.readMessages([msg.key]); } catch {}

    try {
      await plugin.run(ctx);
    } catch (err) {
      logger.error(`[${sessionNumber}] [${plugin.name}] ${err.message}`);
    }
  } catch (err) {
    logger.error(`[${sessionNumber}] handleMessage error: ${err.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// ⚙️ EVENT SETUP
// ═══════════════════════════════════════════════════════════════════
export function setupEvents(sock, sessionNumber) {
  sock.ev.on('group-participants.update', (u) => handleGroupParticipants(sock, u));
  sock.ev.on('groups.update', (list) => {
    for (const g of list || []) invalidateGroupMeta(g.id);
  });
  sock.ev.on('messages.update', (u) => handleAntidelete(sock, u));
  sock.ev.on('call', (c) => handleAntiCall(sock, c));
}