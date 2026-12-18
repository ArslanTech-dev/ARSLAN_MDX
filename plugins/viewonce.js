/**
 * 🤖 VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (Owner Only)
 */

import { downloadMediaMessage, normalizeMessageContent } from '@whiskeysockets/baileys';
import { viewOnceCache } from '../handlers/message.js';
import logger from '../utils/logger.js';

function deepUnwrap(quoted) {
  if (!quoted) return null;
  let inner = normalizeMessageContent(quoted) || quoted;

  const loop = (c) => {
    if (!c) return c;
    if (c.viewOnceMessage?.message) return loop(c.viewOnceMessage.message);
    if (c.viewOnceMessageV2?.message) return loop(c.viewOnceMessageV2.message);
    if (c.viewOnceMessageV2Extension?.message) return loop(c.viewOnceMessageV2Extension.message);
    if (c.ephemeralMessage?.message) return loop(c.ephemeralMessage.message);
    return c;
  };

  inner = loop(inner);

  if (inner.imageMessage) return { type: 'imageMessage', kind: 'image', data: inner.imageMessage };
  if (inner.videoMessage) return { type: 'videoMessage', kind: 'video', data: inner.videoMessage };
  if (inner.audioMessage) return { type: 'audioMessage', kind: 'audio', data: inner.audioMessage };
  return null;
}

export const vv = {
  name: 'vv',
  aliases: ['viewonce', 'reveal', 'retrive'],
  ownerOnly: true, // 🔒 Sirf Owner / Super Owner
  async run(ctx) {
    try {
      const m = ctx.msg?.message || {};
      const ctxInfo =
        m.extendedTextMessage?.contextInfo ||
        m.imageMessage?.contextInfo ||
        m.videoMessage?.contextInfo ||
        m.stickerMessage?.contextInfo;

      const quoted = ctxInfo?.quotedMessage;
      if (!quoted) {
        return ctx.reply(`> ❌ Reply karo kisi *View-Once* photo/video/voice pe.`);
      }

      try { await ctx.react('🐳'); } catch {}

      let buffer = null;
      let kind = null;
      let mimetype = null;

      // 1. Cache check (fast + reliable)
      const cached = viewOnceCache.get(ctxInfo.stanzaId);
      if (cached) {
        buffer = cached.buffer;
        kind = cached.kind;
        mimetype = cached.mimetype;
        logger.info(`[VV] Cache HIT: ${ctxInfo.stanzaId}`);
      } else {
        // 2. Direct fallback download
        const media = deepUnwrap(quoted);
        if (!media) {
          return ctx.reply(`> ❌ Ye koi View-Once media nahi hai.`);
        }

        const fakeMsg = {
          key: {
            remoteJid: ctx.from,
            id: ctxInfo.stanzaId,
            fromMe: false,
            participant: ctxInfo.participant || ctx.sender
          },
          message: { [media.type]: media.data }
        };

        buffer = await downloadMediaMessage(
          fakeMsg,
          'buffer',
          {},
          {
            logger,
            reuploadRequest: ctx.sock.updateMediaMessage
          }
        );
        kind = media.kind;
        mimetype = media.data.mimetype;
      }

      if (!buffer || buffer.length === 0) {
        throw new Error('Empty media buffer');
      }

      const caption = `POWERED by ARSLAN MD🖤`;

      if (kind === 'image') {
        await ctx.send({ image: buffer, caption });
      } else if (kind === 'video') {
        await ctx.send({ video: buffer, caption });
      } else if (kind === 'audio') {
        await ctx.send({
          audio: buffer,
          mimetype: mimetype || 'audio/ogg; codecs=opus',
          ptt: true
        });
        await ctx.reply(`> ${caption}`);
      }

      try { await ctx.react('✅'); } catch {}
    } catch (err) {
      logger.error(`[VV] Error: ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> ❌ Media expire ho chuki hai ya download nahi ho saka.`);
    }
  }
};