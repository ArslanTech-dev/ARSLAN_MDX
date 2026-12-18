/**
 * 🪾 VIEWONCE2.JS — ARSLAN MDX · Stealth ViewOnce (Owner Only)
 */

import { downloadMediaMessage, normalizeMessageContent } from '@whiskeysockets/baileys';
import { viewOnceCache } from '../handlers/message.js';
import logger from '../utils/logger.js';

const TRIGGERS = [
  'beautiful', '*', 'cute', 'oh', '🙂', 'nice', 'ok',
  '❤️', '😘', '❤', '😍', '🔥', '?', '👀', 'wow', '👍',
  'beauty', 'okay', 'okk', 'k', 'yes', 'hm', 'hmm'
];

function getContextInfo(msg) {
  const m = msg?.message || {};
  return (
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.videoMessage?.contextInfo ||
    m.audioMessage?.contextInfo ||
    null
  );
}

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

export const viewonce2 = {
  name: 'viewonce2',
  aliases: [],
  noPrefix: true,
  requiresReply: true,
  ownerOnly: true, // 🔒 Sirf Owner / Super Owner
  triggers: TRIGGERS,

  async run(ctx) {
    const { sock, msg, react } = ctx;
    const ctxInfo = getContextInfo(msg);
    if (!ctxInfo?.quotedMessage) return;

    let buffer = null;
    let kind = null;
    let mimetype = null;

    try {
      // 1. Cache check
      const cached = viewOnceCache.get(ctxInfo.stanzaId);
      if (cached) {
        buffer = cached.buffer;
        kind = cached.kind;
        mimetype = cached.mimetype;
      } else {
        // 2. Fallback direct download
        const media = deepUnwrap(ctxInfo.quotedMessage);
        if (!media) return;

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
            reuploadRequest: sock.updateMediaMessage
          }
        );
        kind = media.kind;
        mimetype = media.data.mimetype;
      }

      if (!buffer || buffer.length === 0) return;

      try { await react('📥'); } catch {}

      const caption = `POWERED by ARSLAN MD🖤`;
      const payload = { caption };

      if (kind === 'image') {
        payload.image = buffer;
      } else if (kind === 'video') {
        payload.video = buffer;
      } else if (kind === 'audio') {
        delete payload.caption;
        payload.audio = buffer;
        payload.mimetype = mimetype || 'audio/ogg; codecs=opus';
        payload.ptt = true;
      }

      // 🔒 Owner ke Self-Chat (DM) mein bhejo
      const botJid = sock.user?.id
        ? sock.user.id.split(':')[0] + '@s.whatsapp.net'
        : null;

      if (botJid) {
        await sock.sendMessage(botJid, payload);
        if (kind === 'audio') {
          await sock.sendMessage(botJid, { text: caption });
        }
      }

      try { await react('✅'); } catch {}
    } catch (err) {
      logger.error(`[VV2] Error: ${err.message}`);
      try { await react('❌'); } catch {}
    }
  }
};