/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║ VIEWONCE CORE — ARSLAN MDX (v2 · Group-Strong)                   ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ • view_once_unavailable stub detection                           ║
 * ║ • Deep wrapper peel (associatedChildMessage + viewOnceV2Ext)     ║
 * ║ • 5-strategy download cascade                                    ║
 * ║ • Group-aware arrival cache + original message store             ║
 * ║ • Participant-aware store lookup (group replies)                 ║
 * ║ • listStoredMedia() helper for group media history               ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */
import {
  downloadContentFromMessage,
  downloadMediaMessage,
  normalizeMessageContent,
  jidNormalizedUser
} from '@whiskeysockets/baileys';
import logger from '../utils/logger.js';

const SILENT_LOGGER = { level: 'silent', info: () => {}, warn: () => {}, error: () => {}, debug: () => {}, trace: () => {}, child: () => SILENT_LOGGER };

// ─── Limits ───
const CACHE_MAX_ENTRIES = 40;
const CACHE_MAX_BYTES = 48 * 1024 * 1024;
const CACHE_TTL_MS = 30 * 60 * 1000;
const STORE_MAX_CHATS = 100;
const STORE_MAX_PER_CHAT = 30;
const MAX_AUTO_CACHE_BYTES = 25 * 1024 * 1024;

// ─── JID helpers (LID-safe) ───
const normJid = (j) => { try { return j ? jidNormalizedUser(j) : null; } catch { return j || null; } };
const isGroupJid = (jid) => String(jid || '').endsWith('@g.us');

// ═══════════════════════════════════════════════════════════════════
// STUB DETECTION
// ═══════════════════════════════════════════════════════════════════
export function isViewOnceUnavailableStub(msg) {
  if (!msg) return false;
  const params = msg.messageStubParameters || [];
  if (params.includes('view_once_unavailable')) return true;
  if (msg.key?.isViewOnce === true && (!msg.message || !Object.keys(msg.message).length)) {
    return true;
  }
  return false;
}

// ═══════════════════════════════════════════════════════════════════
// WRAPPER PEELING (deep — group + naye Baileys)
// ═══════════════════════════════════════════════════════════════════
function unwrapWrappers(message) {
  let m = message;
  for (let i = 0; i < 12 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
    if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue; }
    if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue; }
    if (m.messageContextInfo && Object.keys(m).length > 1) {
      const { messageContextInfo: _, ...rest } = m;
      if (Object.keys(rest).length) { m = rest; continue; }
    }
    break;
  }
  return m || {};
}

function unwrapForDownload(inner) {
  let m = inner;
  for (let i = 0; i < 10 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
    if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue; }
    if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.messageContextInfo && Object.keys(m).length > 1) {
      const { messageContextInfo: _, ...rest } = m;
      if (Object.keys(rest).length) { m = rest; continue; }
    }
    break;
  }
  return m || inner;
}

// ═══════════════════════════════════════════════════════════════════
// DETECTION (strong — viewOnce wrapper ke andar associatedChild bhi peel)
// ═══════════════════════════════════════════════════════════════════
export function detectViewOnce(quotedMsg) {
  if (!quotedMsg) return null;

  // Top-level peel (messageContextInfo strip + associatedChild)
  let m = quotedMsg;
  for (let i = 0; i < 12 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.messageContextInfo && Object.keys(m).length > 1) {
      const { messageContextInfo: _, ...rest } = m;
      if (Object.keys(rest).length) { m = rest; continue; }
    }
    break;
  }

  // ViewOnce wrapper se media nikaalo — inner ko deep peel karke
  const fromWrapper = (node) => {
    if (!node) return null;
    const peeled = unwrapWrappers(node);
    if (peeled.imageMessage) return { mtype: 'image', msgObj: peeled.imageMessage, inner: peeled };
    if (peeled.videoMessage) return { mtype: 'video', msgObj: peeled.videoMessage, inner: peeled };
    if (peeled.audioMessage) {
      const mtype = peeled.audioMessage.ptt ? 'ptt' : 'audio';
      return { mtype, msgObj: peeled.audioMessage, inner: peeled };
    }
    return null;
  };

  const r1 = fromWrapper(m.viewOnceMessage?.message);
  if (r1) return r1;
  const r2 = fromWrapper(m.viewOnceMessageV2?.message);
  if (r2) return r2;
  const r3 = fromWrapper(m.viewOnceMessageV2Extension?.message);
  if (r3) return r3;

  // Flat viewOnce flag fallback (normalize + deep peel)
  let normalised = quotedMsg;
  try { normalised = normalizeMessageContent(quotedMsg) || quotedMsg; } catch {}
  const q = unwrapWrappers(normalised);
  if (q.imageMessage?.viewOnce) return { mtype: 'image', msgObj: q.imageMessage, inner: q };
  if (q.videoMessage?.viewOnce) return { mtype: 'video', msgObj: q.videoMessage, inner: q };
  if (q.audioMessage?.viewOnce) {
    const mtype = q.audioMessage.ptt ? 'ptt' : 'audio';
    return { mtype, msgObj: q.audioMessage, inner: q };
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// MEDIA KEY HELPERS
// ═══════════════════════════════════════════════════════════════════
function mediaKeyByteLength(mediaKey) {
  if (!mediaKey) return 0;
  if (Buffer.isBuffer(mediaKey) || mediaKey instanceof Uint8Array) return mediaKey.length;
  if (typeof mediaKey === 'string') { try { return Buffer.from(mediaKey, 'base64').length; } catch { return 0; } }
  if (Array.isArray(mediaKey)) return mediaKey.length;
  if (typeof mediaKey === 'object') {
    if (Array.isArray(mediaKey.data)) return mediaKey.data.length;
    return Object.keys(mediaKey).filter(k => /^\d+$/.test(k)).length;
  }
  return 0;
}

export function hasUsableMediaKey(mediaNode) {
  return mediaKeyByteLength(mediaNode?.mediaKey) >= 16;
}

function ensureMediaKeyBuffer(msgObj) {
  if (!msgObj) return msgObj;
  const mk = msgObj.mediaKey;
  if (!mk) return msgObj;
  if (Buffer.isBuffer(mk) || mk instanceof Uint8Array) return msgObj;
  if (typeof mk === 'string') return { ...msgObj, mediaKey: Buffer.from(mk, 'base64') };
  if (typeof mk === 'object') {
    const values = Array.isArray(mk.data) ? mk.data : Object.keys(mk).filter(k => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b)).map(k => mk[k]);
    return { ...msgObj, mediaKey: Uint8Array.from(values) };
  }
  return msgObj;
}

function normaliseInnerMediaKeys(inner) {
  if (!inner || typeof inner !== 'object') return inner;
  const clone = { ...inner };
  for (const key of ['imageMessage', 'videoMessage', 'audioMessage']) {
    if (clone[key]) clone[key] = ensureMediaKeyBuffer(clone[key]);
  }
  for (const wk of ['associatedChildMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'ephemeralMessage', 'documentWithCaptionMessage']) {
    if (clone[wk]?.message) {
      clone[wk] = { ...clone[wk], message: normaliseInnerMediaKeys(clone[wk].message) };
    }
  }
  return clone;
}

async function streamToBuffer(stream) {
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    if (!part.length) continue;
    chunks.push(part);
    total += part.length;
  }
  return total ? Buffer.concat(chunks, total) : Buffer.alloc(0);
}

async function downloadContentBuffer(msgObj, mediaType) {
  const typeKey = mediaType === 'ptt' ? 'audio' : mediaType;
  const stream = await downloadContentFromMessage(ensureMediaKeyBuffer(msgObj), typeKey);
  return streamToBuffer(stream);
}

// ═══════════════════════════════════════════════════════════════════
// 5-STRATEGY DOWNLOAD CASCADE
// ═══════════════════════════════════════════════════════════════════
export async function robustDownload(sock, quotedKey, msgObj, inner, mtype, rawQuoted) {
  const typeKey = mtype === 'ptt' ? 'audio' : mtype;
  const mediaTypeKey = `${typeKey}Message`;
  if (!hasUsableMediaKey(msgObj)) {
    logger.warn('[VV-DL] skipped: media stub has no usable mediaKey');
    return null;
  }

  // S1: direct CDN download
  if (msgObj?.url || msgObj?.directPath) {
    try {
      const buf = await downloadContentBuffer(msgObj, mtype);
      if (buf?.length) { logger.info('[VV-DL] S1 ok'); return buf; }
    } catch (e) { logger.warn(`[VV-DL] S1 fail: ${e.message}`); }
  }

  // S2: peel rawQuoted fresh
  if (rawQuoted) {
    try {
      let rq = rawQuoted;
      for (let i = 0; i < 8 && rq; i++) {
        if (rq.associatedChildMessage?.message) { rq = rq.associatedChildMessage.message; continue; }
        if (rq.ephemeralMessage?.message) { rq = rq.ephemeralMessage.message; continue; }
        if (rq.viewOnceMessageV2Extension?.message) { rq = rq.viewOnceMessageV2Extension.message; continue; }
        if (rq.viewOnceMessageV2?.message) { rq = rq.viewOnceMessageV2.message; continue; }
        if (rq.viewOnceMessage?.message) { rq = rq.viewOnceMessage.message; continue; }
        if (rq.documentWithCaptionMessage?.message) { rq = rq.documentWithCaptionMessage.message; continue; }
        if (rq.messageContextInfo && Object.keys(rq).length > 1) {
          const { messageContextInfo: _, ...rest } = rq;
          if (Object.keys(rest).length) { rq = rest; continue; }
        }
        break;
      }
      const rawNode = rq[mediaTypeKey];
      if (rawNode?.url || rawNode?.directPath) {
        if (!hasUsableMediaKey(rawNode)) throw new Error('Raw media node has no usable mediaKey');
        const buf = await streamToBuffer(await downloadContentFromMessage(ensureMediaKeyBuffer(rawNode), typeKey));
        if (buf.length) { logger.info('[VV-DL] S2 ok'); return buf; }
      }
    } catch (e) { logger.warn(`[VV-DL] S2 fail: ${e.message}`); }
  }

  // S3: updateMediaMessage refresh
  if (typeof sock.updateMediaMessage === 'function') {
    try {
      const stubNode = ensureMediaKeyBuffer(msgObj);
      const fakeForReupload = { key: quotedKey, message: { [mediaTypeKey]: stubNode } };
      const refreshed = await sock.updateMediaMessage(fakeForReupload);
      const refreshedNode = refreshed?.message?.[mediaTypeKey] || fakeForReupload.message[mediaTypeKey];
      if (refreshedNode?.url || refreshedNode?.directPath) {
        const buf = await streamToBuffer(await downloadContentFromMessage(ensureMediaKeyBuffer(refreshedNode), typeKey));
        if (buf.length) { logger.info('[VV-DL] S3 ok'); return buf; }
      }
    } catch (e) { logger.warn(`[VV-DL] S3 fail: ${e.message}`); }
  }

  // S4: reupload + downloadMediaMessage
  try {
    const fixedInner = normaliseInnerMediaKeys(unwrapForDownload(inner));
    const fakeMsg = { key: quotedKey, message: fixedInner };
    let messageForDownload = fakeMsg;
    if (typeof sock.updateMediaMessage === 'function') {
      try {
        const refreshed = await sock.updateMediaMessage(fakeMsg);
        if (refreshed?.message) messageForDownload = refreshed;
      } catch {}
    }
    const buf = await downloadMediaMessage(messageForDownload, 'buffer', {}, {
      logger: SILENT_LOGGER,
      reuploadRequest: typeof sock.updateMediaMessage === 'function' ? sock.updateMediaMessage.bind(sock) : undefined
    });
    if (buf?.length) { logger.info('[VV-DL] S4 ok'); return buf; }
  } catch (e) { logger.warn(`[VV-DL] S4 fail: ${e.message}`); }

  // S5: bare downloadMediaMessage
  try {
    const fakeMsg = { key: quotedKey, message: normaliseInnerMediaKeys(unwrapForDownload(inner)) };
    const buf = await downloadMediaMessage(fakeMsg, 'buffer', {}, { logger: SILENT_LOGGER });
    if (buf?.length) { logger.info('[VV-DL] S5 ok'); return buf; }
  } catch (e) { logger.warn(`[VV-DL] S5 fail: ${e.message}`); }

  return null;
}

// ═══════════════════════════════════════════════════════════════════
// ARRIVAL CACHE (group-aware) + STORE (participant-aware)
// ═══════════════════════════════════════════════════════════════════
function getCache(sock) {
  if (!sock._viewOnceCache) {
    sock._viewOnceCache = new Map();
    sock._viewOnceCacheBytes = 0;
  }
  return sock._viewOnceCache;
}

function cachePut(sock, id, entry) {
  const cache = getCache(sock);
  const old = cache.get(id);
  if (old) {
    sock._viewOnceCacheBytes -= old.buffer.length;
    cache.delete(id);
  }
  cache.set(id, entry);
  sock._viewOnceCacheBytes += entry.buffer.length;
  while (cache.size > CACHE_MAX_ENTRIES || sock._viewOnceCacheBytes > CACHE_MAX_BYTES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    sock._viewOnceCacheBytes -= cache.get(oldestKey).buffer.length;
    cache.delete(oldestKey);
  }
}

function cacheGet(sock, id, match = {}) {
  const cache = sock?._viewOnceCache;
  if (!cache || !id) return null;
  const entry = cache.get(id);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    sock._viewOnceCacheBytes -= entry.buffer.length;
    cache.delete(id);
    return null;
  }
  // Group-safe: agar dono remoteJid available hain aur match nahi karte → skip (store fallback chalega)
  if (match.remoteJid && entry.remoteJid) {
    if (normJid(match.remoteJid) !== normJid(entry.remoteJid)) return null;
  }
  return entry;
}

function getStore(sock) {
  if (!sock._msgStore) sock._msgStore = new Map();
  return sock._msgStore;
}

function storePut(sock, msg) {
  const jid = msg?.key?.remoteJid;
  const id = msg?.key?.id;
  if (!jid || !id || !msg.message) return;
  const store = getStore(sock);
  let chat = store.get(jid);
  if (!chat) {
    chat = new Map();
    store.set(jid, chat);
    while (store.size > STORE_MAX_CHATS) store.delete(store.keys().next().value);
  } else {
    store.delete(jid);
    store.set(jid, chat);
  }
  chat.set(id, msg);
  while (chat.size > STORE_MAX_PER_CHAT) chat.delete(chat.keys().next().value);
}

// Participant-aware lookup — group replies ke liye.
// Strong match (participant) prefer, warna soft fallback (id match).
function storeFind(sock, remoteJid, id, participant) {
  const store = sock?._msgStore;
  if (!store || !id) return null;
  const wantP = normJid(participant);
  let softMatch = null;

  const check = (hit) => {
    if (!hit?.message) return null;
    const hitP = normJid(hit.key?.participant);
    if (wantP && hitP && hitP === wantP) return hit;   // strong — same sender
    if (!softMatch) softMatch = hit;                    // soft — id match
    return null;
  };

  const direct = store.get(remoteJid)?.get(id);
  if (direct?.message) {
    const strong = check(direct);
    if (strong) return strong;
  }

  for (const chat of store.values()) {
    const hit = chat.get(id);
    if (!hit?.message) continue;
    const strong = check(hit);
    if (strong) return strong;
  }

  return softMatch;
}

function hasMediaNode(message) {
  const m = unwrapForDownload(unwrapWrappers(message));
  return Boolean(m?.imageMessage || m?.videoMessage || m?.audioMessage);
}

// ═══════════════════════════════════════════════════════════════════
// CAPTURE INCOMING (DM + Group dono)
// ═══════════════════════════════════════════════════════════════════
export function captureIncoming(sock, msg) {
  try {
    if (!msg?.key?.id) return;
    if (msg.key.remoteJid === 'status@broadcast') return;
    if (String(msg.key.remoteJid || '').endsWith('@newsletter')) return;

    if (isViewOnceUnavailableStub(msg)) {
      if (!sock._vvUnavailable) sock._vvUnavailable = new Set();
      sock._vvUnavailable.add(msg.key.id);
      if (sock._vvUnavailable.size > 200) {
        sock._vvUnavailable.delete(sock._vvUnavailable.values().next().value);
      }
      logger.warn('[ VV] Unavailable stub received — WhatsApp withheld media.');
      return;
    }
    if (!msg.message) return;
    if (!hasMediaNode(msg.message)) return;

    // Store har media message (DM + group) — original preservation
    storePut(sock, msg);

    // Auto-cache sirf viewonce ke liye (group mein bhi)
    const detected = detectViewOnce(msg.message);
    if (!detected || msg.key.fromMe) return;

    const declared = Number(detected.msgObj?.fileLength || 0);
    if (declared > MAX_AUTO_CACHE_BYTES) return;

    const quotedKey = {
      remoteJid: msg.key.remoteJid,
      id: msg.key.id,
      participant: msg.key.participant   // group mein sender ka JID/LID
    };

    robustDownload(sock, quotedKey, detected.msgObj, detected.inner, detected.mtype, msg.message)
      .then(buf => {
        if (buf?.length) {
          cachePut(sock, msg.key.id, {
            buffer: buf,
            mtype: detected.mtype,
            msgObj: detected.msgObj,
            ts: Date.now(),
            remoteJid: msg.key.remoteJid,
            participant: msg.key.participant
          });
          logger.info(`[ VV] Cached incoming view-once ${detected.mtype} (${msg.key.id})${isGroupJid(msg.key.remoteJid) ? ' [group]' : ''}`);
        }
      })
      .catch(e => logger.warn(`[ VV] Arrival cache fail: ${e.message}`));
  } catch (e) {
    logger.error(`[ VV] captureIncoming error: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════
export function getContextInfo(message) {
  let m = message?.message;
  for (let i = 0; i < 8 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
    if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue; }
    if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue; }
    break;
  }
  if (!m || typeof m !== 'object') return null;
  for (const key of Object.keys(m)) {
    const ci = m[key]?.contextInfo;
    if (ci && (ci.quotedMessage || ci.stanzaId)) return ci;
  }
  return null;
}

export function getQuotedMessage(message) {
  return getContextInfo(message)?.quotedMessage || null;
}

export function selfJid(sock, fallback) {
  try { if (sock?.user?.id) return jidNormalizedUser(sock.user.id); } catch {}
  return fallback;
}

// ═══════════════════════════════════════════════════════════════════
// RETRIEVE VIEWONCE (Full pipeline — DM + Group)
// ═══════════════════════════════════════════════════════════════════
export async function retrieveViewOnce(sock, message) {
  const ctx = getContextInfo(message);
  const rawQuoted = ctx?.quotedMessage || null;
  const quotedId = ctx?.stanzaId || null;
  if (!ctx || (!rawQuoted && !quotedId)) return { status: 'no-quote' };

  const quotedKey = {
    remoteJid: ctx.remoteJid || message.key.remoteJid,
    id: quotedId,
    participant: ctx.participant || undefined
  };

  // 0) Arrival cache (group-aware)
  const cached = cacheGet(sock, quotedId, {
    remoteJid: quotedKey.remoteJid,
    participant: quotedKey.participant
  });
  if (cached) {
    logger.info('[ VV-DL] cache ok');
    return { status: 'ok', buffer: cached.buffer, mtype: cached.mtype, msgObj: cached.msgObj };
  }

  // Stub received on arrival
  if (quotedId && sock._vvUnavailable?.has(quotedId)) return { status: 'unavailable' };

  let detected = detectViewOnce(rawQuoted);

  // 0b) Original store (participant-aware — group replies)
  const original = storeFind(sock, quotedKey.remoteJid, quotedId, quotedKey.participant);
  if (original?.message) {
    // Group mein participant fallback — store se original sender lo
    if (!quotedKey.participant && original.key?.participant) {
      quotedKey.participant = original.key.participant;
    }
    const origDetected = detectViewOnce(original.message);
    if (origDetected?.msgObj) {
      if (!detected) detected = origDetected;
      try {
        const buf = await robustDownload(
          sock,
          quotedKey,
          origDetected.msgObj,
          origDetected.inner,
          origDetected.mtype,
          original.message
        );
        if (buf?.length) {
          logger.info('[ VV-DL] store ok');
          return { status: 'ok', buffer: buf, mtype: origDetected.mtype, msgObj: origDetected.msgObj };
        }
      } catch (e) {
        logger.warn(`[ VV-DL] store download fail: ${e.message}`);
      }
    }
  }

  if (!detected) return { status: 'not-viewonce' };

  // 1) Quoted copy cascade
  let buffer = null;
  try {
    buffer = await robustDownload(sock, quotedKey, detected.msgObj, detected.inner, detected.mtype, rawQuoted);
  } catch (e) {
    logger.warn(`[ VV-DL] cascade error: ${e.message}`);
  }
  if (buffer?.length) {
    return { status: 'ok', buffer, mtype: detected.mtype, msgObj: detected.msgObj };
  }

  return { status: hasUsableMediaKey(detected.msgObj) ? 'failed' : 'no-key', mtype: detected.mtype, msgObj: detected.msgObj };
}

// ═══════════════════════════════════════════════════════════════════
// GROUP MEDIA HISTORY HELPER (future: voalbum / multi-image)
// ═══════════════════════════════════════════════════════════════════
export function listStoredMedia(sock, remoteJid, { limit = 10, participant, viewOnceOnly = false } = {}) {
  const store = sock?._msgStore;
  if (!store) return [];
  const chat = store.get(remoteJid);
  if (!chat) return [];
  const wantP = normJid(participant);
  const out = [];

  for (const [id, msg] of [...chat.entries()].reverse()) {
    if (out.length >= limit) break;
    if (!msg?.message) continue;
    const p = normJid(msg.key?.participant);
    if (wantP && p && p !== wantP) continue;
    const inner = unwrapForDownload(unwrapWrappers(msg.message));
    const hasImg = !!inner.imageMessage;
    const hasVid = !!inner.videoMessage;
    if (!hasImg && !hasVid) continue;

    if (viewOnceOnly) {
      const d = detectViewOnce(msg.message);
      if (!d) continue;
      out.push({ id, msg, detected: d });
    } else {
      out.push({
        id,
        msg,
        detected: { mtype: hasImg ? 'image' : 'video', msgObj: hasImg ? inner.imageMessage : inner.videoMessage, inner }
      });
    }
  }
  return out;
}