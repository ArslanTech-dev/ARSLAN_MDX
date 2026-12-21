/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🐳 VIEWONCE CORE — ARSLAN MDX (REDX Cascade Port)               ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  • view_once_unavailable stub detection                          ║
 * ║  • raw-first detection + associatedChildMessage unwrap           ║
 * ║  • 5-strategy download cascade                                   ║
 * ║  • Arrival cache + original message store                        ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import {
  downloadContentFromMessage,
  downloadMediaMessage,
  normalizeMessageContent,
  jidNormalizedUser
} from '@whiskeysockets/baileys';
import logger from '../utils/logger.js';

const SILENT_LOGGER = {
  level: 'silent',
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
  trace: () => {},
  child: () => SILENT_LOGGER
};

// ─── Limits ───
const CACHE_MAX_ENTRIES = 40;
const CACHE_MAX_BYTES = 48 * 1024 * 1024;
const CACHE_TTL_MS = 30 * 60 * 1000;
const STORE_MAX_CHATS = 100;
const STORE_MAX_PER_CHAT = 30;
const MAX_AUTO_CACHE_BYTES = 25 * 1024 * 1024;

// ═══════════════════════════════════════════════════════════════════
// 🚨 STUB DETECTION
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
// 📦 WRAPPER PEELING
// ═══════════════════════════════════════════════════════════════════
function unwrapWrappers(message) {
  let m = message;
  for (let i = 0; i < 10 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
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
  for (let i = 0; i < 8 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue; }
    if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue; }
    if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    break;
  }
  return m || inner;
}

// ═══════════════════════════════════════════════════════════════════
// 🔍 DETECTION
// ═══════════════════════════════════════════════════════════════════
export function detectViewOnce(quotedMsg) {
  if (!quotedMsg) return null;

  let m = quotedMsg;
  for (let i = 0; i < 10 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
    if (m.messageContextInfo && Object.keys(m).length > 1) {
      const { messageContextInfo: _, ...rest } = m;
      if (Object.keys(rest).length) { m = rest; continue; }
    }
    break;
  }

  function extractMedia(inner, wrapperKey) {
    if (!inner) return null;
    if (inner.imageMessage) {
      return { mtype: 'image', msgObj: inner.imageMessage, inner: { [wrapperKey]: { message: inner } } };
    }
    if (inner.videoMessage) {
      return { mtype: 'video', msgObj: inner.videoMessage, inner: { [wrapperKey]: { message: inner } } };
    }
    if (inner.audioMessage) {
      const mtype = inner.audioMessage.ptt ? 'ptt' : 'audio';
      return { mtype, msgObj: inner.audioMessage, inner: { [wrapperKey]: { message: inner } } };
    }
    return null;
  }

  const r1 = extractMedia(m.viewOnceMessage?.message, 'viewOnceMessage');
  if (r1) return r1;
  const r2 = extractMedia(m.viewOnceMessageV2?.message, 'viewOnceMessageV2');
  if (r2) return r2;
  const r3 = extractMedia(m.viewOnceMessageV2Extension?.message, 'viewOnceMessageV2Extension');
  if (r3) return r3;

  // Fallback: flat viewOnce flag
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
// 🔐 MEDIA KEY HELPERS
// ═══════════════════════════════════════════════════════════════════
function mediaKeyByteLength(mediaKey) {
  if (!mediaKey) return 0;
  if (Buffer.isBuffer(mediaKey) || mediaKey instanceof Uint8Array) return mediaKey.length;
  if (typeof mediaKey === 'string') {
    try { return Buffer.from(mediaKey, 'base64').length; } catch { return 0; }
  }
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
    const values = Array.isArray(mk.data)
      ? mk.data
      : Object.keys(mk)
          .filter(k => /^\d+$/.test(k))
          .sort((a, b) => Number(a) - Number(b))
          .map(k => mk[k]);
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
  for (const wk of [
    'associatedChildMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'ephemeralMessage',
    'documentWithCaptionMessage'
  ]) {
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
// 🎯 5-STRATEGY DOWNLOAD CASCADE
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
      for (let i = 0; i < 6 && rq; i++) {
        if (rq.associatedChildMessage?.message) { rq = rq.associatedChildMessage.message; continue; }
        if (rq.ephemeralMessage?.message) { rq = rq.ephemeralMessage.message; continue; }
        if (rq.viewOnceMessageV2Extension?.message) { rq = rq.viewOnceMessageV2Extension.message; continue; }
        if (rq.viewOnceMessageV2?.message) { rq = rq.viewOnceMessageV2.message; continue; }
        if (rq.viewOnceMessage?.message) { rq = rq.viewOnceMessage.message; continue; }
        if (rq.documentWithCaptionMessage?.message) { rq = rq.documentWithCaptionMessage.message; continue; }
        break;
      }
      const rawNode = rq[mediaTypeKey];
      if (rawNode?.url || rawNode?.directPath) {
        if (!hasUsableMediaKey(rawNode)) throw new Error('Raw media node has no usable mediaKey');
        const buf = await streamToBuffer(
          await downloadContentFromMessage(ensureMediaKeyBuffer(rawNode), typeKey)
        );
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
        const buf = await streamToBuffer(
          await downloadContentFromMessage(ensureMediaKeyBuffer(refreshedNode), typeKey)
        );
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
      reuploadRequest: typeof sock.updateMediaMessage === 'function'
        ? sock.updateMediaMessage.bind(sock)
        : undefined
    });
    if (buf?.length) { logger.info('[VV-DL] S4 ok'); return buf; }
  } catch (e) { logger.warn(`[VV-DL] S4 fail: ${e.message}`); }

  // S5: bare downloadMediaMessage
  try {
    const fakeMsg = {
      key: quotedKey,
      message: normaliseInnerMediaKeys(unwrapForDownload(inner))
    };
    const buf = await downloadMediaMessage(fakeMsg, 'buffer', {}, { logger: SILENT_LOGGER });
    if (buf?.length) { logger.info('[VV-DL] S5 ok'); return buf; }
  } catch (e) { logger.warn(`[VV-DL] S5 fail: ${e.message}`); }

  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 💾 ARRIVAL CACHE + STORE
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

function cacheGet(sock, id) {
  const cache = sock?._viewOnceCache;
  if (!cache || !id) return null;
  const entry = cache.get(id);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    sock._viewOnceCacheBytes -= entry.buffer.length;
    cache.delete(id);
    return null;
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

function storeFind(sock, remoteJid, id) {
  const store = sock?._msgStore;
  if (!store || !id) return null;
  const direct = store.get(remoteJid)?.get(id);
  if (direct?.message) return direct;
  for (const chat of store.values()) {
    const hit = chat.get(id);
    if (hit?.message) return hit;
  }
  return null;
}

function hasMediaNode(message) {
  const m = unwrapForDownload(unwrapWrappers(message));
  return Boolean(m?.imageMessage || m?.videoMessage || m?.audioMessage);
}

// ═══════════════════════════════════════════════════════════════════
// 📥 CAPTURE INCOMING
// ═══════════════════════════════════════════════════════════════════
export function captureIncoming(sock, msg) {
  try {
    if (!msg?.key?.id) return;
    if (msg.key.remoteJid === 'status@broadcast') return;

    if (isViewOnceUnavailableStub(msg)) {
      if (!sock._vvUnavailable) sock._vvUnavailable = new Set();
      sock._vvUnavailable.add(msg.key.id);
      if (sock._vvUnavailable.size > 200) {
        sock._vvUnavailable.delete(sock._vvUnavailable.values().next().value);
      }
      logger.warn('[🐳 VV] Unavailable stub received — WhatsApp withheld media.');
      return;
    }

    if (!msg.message) return;
    if (!hasMediaNode(msg.message)) return;

    storePut(sock, msg);

    const detected = detectViewOnce(msg.message);
    if (!detected || msg.key.fromMe) return;

    const declared = Number(detected.msgObj?.fileLength || 0);
    if (declared > MAX_AUTO_CACHE_BYTES) return;

    const quotedKey = {
      remoteJid: msg.key.remoteJid,
      id: msg.key.id,
      participant: msg.key.participant
    };

    robustDownload(sock, quotedKey, detected.msgObj, detected.inner, detected.mtype, msg.message)
      .then(buf => {
        if (buf?.length) {
          cachePut(sock, msg.key.id, {
            buffer: buf,
            mtype: detected.mtype,
            msgObj: detected.msgObj,
            ts: Date.now()
          });
          logger.info(`[🐳 VV] Cached incoming view-once ${detected.mtype} (${msg.key.id})`);
        }
      })
      .catch(e => logger.warn(`[🐳 VV] Arrival cache fail: ${e.message}`));
  } catch (e) {
    logger.error(`[🐳 VV] captureIncoming error: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 🔎 HELPERS
// ═══════════════════════════════════════════════════════════════════
export function getContextInfo(message) {
  let m = message?.message;
  for (let i = 0; i < 6 && m; i++) {
    if (m.associatedChildMessage?.message) { m = m.associatedChildMessage.message; continue; }
    if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue; }
    if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue; }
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
  try {
    if (sock?.user?.id) return jidNormalizedUser(sock.user.id);
  } catch {}
  return fallback;
}

// ═══════════════════════════════════════════════════════════════════
// 🎯 RETRIEVE VIEWONCE (Full pipeline)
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

  // 0) Arrival cache
  const cached = cacheGet(sock, quotedId);
  if (cached) {
    logger.info('[🐳 VV-DL] cache ok');
    return { status: 'ok', buffer: cached.buffer, mtype: cached.mtype, msgObj: cached.msgObj };
  }

  // Stub received on arrival
  if (quotedId && sock._vvUnavailable?.has(quotedId)) return { status: 'unavailable' };

  let detected = detectViewOnce(rawQuoted);

  // 0b) Original store
  let original = storeFind(sock, quotedKey.remoteJid, quotedId);
  if (original?.message) {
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
          logger.info('[🐳 VV-DL] store ok');
          return { status: 'ok', buffer: buf, mtype: origDetected.mtype, msgObj: origDetected.msgObj };
        }
      } catch (e) { logger.warn(`[🐳 VV-DL] store download fail: ${e.message}`); }
    }
  }

  if (!detected) return { status: 'not-viewonce' };

  // 1) Quoted copy cascade
  let buffer = null;
  try {
    buffer = await robustDownload(
      sock,
      quotedKey,
      detected.msgObj,
      detected.inner,
      detected.mtype,
      rawQuoted
    );
  } catch (e) { logger.warn(`[🐳 VV-DL] cascade error: ${e.message}`); }

  if (buffer?.length) {
    return { status: 'ok', buffer, mtype: detected.mtype, msgObj: detected.msgObj };
  }
  return {
    status: hasUsableMediaKey(detected.msgObj) ? 'failed' : 'no-key',
    mtype: detected.mtype,
    msgObj: detected.msgObj
  };
}