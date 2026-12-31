/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║ 🎞️ VOALBUM.JS — ARSLAN MDX ViewOnce Album                        ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ Reply to an image with .voalbum → bundles recent images from     ║
 * ║ the same sender as a single ViewOnce album.                      ║
 * ║ Commands: voalbum (aliases: viewoncealbum, voa)                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent
} from '@whiskeysockets/baileys';
import {
  robustDownload,
  getContextInfo,
  listStoredMedia,
  hasUsableMediaKey
} from '../lib/viewonce.js';
import logger from '../utils/logger.js';

// ─── Constants ───
const albumCooldown = new Map();
const CD_MS = 60 * 1000;
const RELAY_DELAY_MS = 400;
const DOWNLOAD_TIMEOUT_MS = 15000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Cooldown cleanup
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of albumCooldown.entries()) {
    if (now - v > CD_MS * 5) albumCooldown.delete(k);
  }
}, 5 * 60 * 1000).unref?.();

// ─── Unwrap helper (mirror of lib/viewonce.js) ───
function unwrap(msg) {
  let m = msg;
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

// ─── Download wrapper with timeout ───
async function downloadWithTimeout(sock, key, msgObj, inner, mtype, raw) {
  if (!hasUsableMediaKey(msgObj)) return null;
  return await Promise.race([
    robustDownload(sock, key, msgObj, inner, mtype, raw).catch(() => null),
    new Promise((resolve) => setTimeout(() => resolve(null), DOWNLOAD_TIMEOUT_MS))
  ]);
}

// ═══════════════════════════════════════════════════════════════════
// PLUGIN
// ═══════════════════════════════════════════════════════════════════
export const voalbum = {
  name: 'voalbum',
  aliases: ['viewoncealbum', 'voa'],
  async run(ctx) {
    await ctx.react('🎞️');

    // ─── 1. Cooldown ───
    const cdKey = `${ctx.from}|${ctx.sender}`;
    const last = albumCooldown.get(cdKey) || 0;
    if (Date.now() - last < CD_MS) {
      const wait = Math.ceil((CD_MS - (Date.now() - last)) / 1000);
      return ctx.reply(`> ⏳ Wait *${wait}s* before next album.`);
    }

    // ─── 2. Parse want count ───
    const parsed = parseInt(ctx.args[0], 10);
    const want = Number.isNaN(parsed) ? 10 : Math.min(10, Math.max(2, parsed));

    // ─── 3. Reply context ───
    const ctxInfo = getContextInfo(ctx.msg);
    if (!ctxInfo?.quotedMessage) {
      return ctx.reply(
        `> ❌ Reply to an image with \`.voalbum\`\n` +
        `> Optional: \`.voalbum 3\` = last 3 images`
      );
    }

    const quotedInner = unwrap(ctxInfo.quotedMessage);
    if (!quotedInner.imageMessage) {
      return ctx.reply('> ❌ Quoted message is not an image.');
    }

    const participant = ctxInfo.participant || ctx.sender;
    const images = [];
    const seenKeys = new Set();

    const pushImage = (buf, keyStr) => {
      if (!buf?.length) return false;
      if (keyStr && seenKeys.has(keyStr)) return false;
      images.push(buf);
      if (keyStr) seenKeys.add(keyStr);
      return true;
    };

    // ─── 4. Download quoted image ───
    try {
      const qbuf = await downloadWithTimeout(
        ctx.sock,
        { remoteJid: ctx.from, id: ctxInfo.stanzaId, participant: ctxInfo.participant },
        quotedInner.imageMessage,
        quotedInner,
        'image',
        ctxInfo.quotedMessage
      );
      const qKey = quotedInner.imageMessage?.mediaKey;
      const qKeyStr = qKey ? Buffer.from(qKey).toString('base64') : null;
      pushImage(qbuf, qKeyStr);
    } catch (e) {
      logger.warn(`[VOALBUM] quoted download failed: ${e.message}`);
    }

    // ─── 5. Pull more images from store (same sender) ───
    if (images.length < want) {
      const stored = listStoredMedia(ctx.sock, ctx.from, { limit: want + 10, participant });
      for (const item of stored) {
        if (images.length >= want) break;
        if (item.detected.mtype !== 'image') continue;
        if (item.id === ctxInfo.stanzaId) continue;
        const mk = item.detected.msgObj?.mediaKey;
        const mkStr = mk ? Buffer.from(mk).toString('base64') : null;
        if (mkStr && seenKeys.has(mkStr)) continue;

        try {
          const buf = await downloadWithTimeout(
            ctx.sock,
            { remoteJid: ctx.from, id: item.id, participant: item.msg.key?.participant },
            item.detected.msgObj,
            item.detected.inner,
            'image',
            item.msg.message
          );
          pushImage(buf, mkStr);
        } catch (e) {
          logger.warn(`[VOALBUM] store item ${item.id} failed: ${e.message}`);
        }
      }
    }

    if (images.length < 2) {
      return ctx.reply(
        `> ❌ Only *${images.length}* image found. Send at least 2 images first, ` +
        `then reply to the last one with \`.voalbum\``
      );
    }

    // ─── 6. Reverse for chronological order ───
    images.reverse();

    // ─── 7. Set cooldown ───
    albumCooldown.set(cdKey, Date.now());

    // ─── 8. Try album send ───
    let sent = 0;
    let albumUsed = false;

    try {
      const album = await ctx.sock.sendMessage(ctx.from, {
        album: { expectedImageCount: images.length, expectedVideoCount: 0 }
      });

      if (!album?.key?.id) throw new Error('Album shell returned no key');
      albumUsed = true;

      const userJid = ctx.sock.user?.id || `${ctx.botNumber}@s.whatsapp.net`;

      for (let i = 0; i < images.length; i++) {
        try {
          const media = await prepareWAMessageMedia(
            { image: images[i] },
            { upload: ctx.sock.waUploadToServer }
          );
          const imgMsg = media.imageMessage;
          imgMsg.viewOnce = true;

          const msg = generateWAMessageFromContent(
            ctx.from,
            {
              imageMessage: imgMsg,
              messageContextInfo: {
                messageAssociation: {
                  parentMessageKey: album.key,
                  messageIndex: i
                }
              }
            },
            { userJid }
          );

          await ctx.sock.relayMessage(ctx.from, msg.message, { messageId: msg.key.id });
          sent++;
          await sleep(RELAY_DELAY_MS);
        } catch (e) {
          logger.error(`[VOALBUM] album image ${i + 1}/${images.length} failed: ${e.message}`);
          break;
        }
      }
    } catch (albumErr) {
      logger.warn(`[VOALBUM] album API failed: ${albumErr.message} — trying individual fallback`);
    }

    // ─── 9. Fallback: individual ViewOnce (album API unavailable) ───
    if (!albumUsed) {
      logger.info('[VOALBUM] Individual fallback (album API unavailable)');
      for (let i = 0; i < images.length; i++) {
        try {
          await ctx.sock.sendMessage(ctx.from, {
            image: images[i],
            viewOnce: true
          });
          sent++;
          await sleep(RELAY_DELAY_MS);
        } catch (e) {
          logger.error(`[VOALBUM] fallback image ${i + 1} failed: ${e.message}`);
          break;
        }
      }
    }

    // ─── 10. Feedback ───
    if (sent === images.length) {
      await ctx.react('✅');
    } else if (sent > 0) {
      await ctx.reply(`> ⚠️ Only *${sent}/${images.length}* images sent.`);
      await ctx.react('⚠️');
    } else {
      await ctx.reply('> ❌ Failed to send album.');
      await ctx.react('❌');
    }
  }
};