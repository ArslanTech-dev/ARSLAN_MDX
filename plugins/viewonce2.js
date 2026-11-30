/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🪾 VIEWONCE2.JS — ARSLAN MDX · Stealth ViewOnce Retriever       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage, normalizeMessageContent } from 'redxbailays-v1'; // 🔑 Naya Package
import { cleanJid } from '../utils/helper.js';
import logger from '../utils/logger.js';

const TRIGGERS = [
  'beautiful', '*', 'cute', 'oh', '🙂', 'nice', 'ok',
  '❤️', '😘', '❤', '😍', '🔥', '?', '👀', 'wow', '👍',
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

export const viewonce2 = {
  name: 'viewonce2',
  aliases: [],
  noPrefix: true,
  requiresReply: true,
  triggers: TRIGGERS,

  async run(ctx) {
    const { sock, msg, sender, reply, react } = ctx;

    const ctxInfo = getContextInfo(msg);
    if (!ctxInfo?.quotedMessage) return;

    const quoted = ctxInfo.quotedMessage;
    let innerMsg = normalizeMessageContent(quoted) || quoted;
    
    if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
    if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;

    const type = Object.keys(innerMsg)[0];
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return;

    try { await react('📥'); } catch {}

    try {
      const fakeMsg = {
        key: {
            remoteJid: ctx.from,
            id: ctxInfo.stanzaId,
            fromMe: false,
            participant: ctxInfo.participant || sender
        },
        message: { [type]: innerMsg[type] }
      };

      const buffer = await downloadMediaMessage(
        fakeMsg,
        'buffer',
        {},
        { logger, reuploadRequest: sock.updateMediaMessage }
      );

      const caption =
        `> 🪾 *VIEW-ONCE RETRIEVED*\n` +
        `> ────────────────\n` +
        `> 📥 \`Type : ${type.replace('Message', '').toUpperCase()}\`\n` +
        `> 👤 \`From : @${cleanJid(sender)}\`\n` +
        `> ────────────────\n` +
        `> 💫 _POWERED BY ARSLAN MD_ 💫`;

      const payload = { caption, mentions: [sender] };
      if (type === 'imageMessage') payload.image = buffer;
      else if (type === 'videoMessage') payload.video = buffer;
      else if (type === 'audioMessage') {
        payload.audio = buffer;
        payload.mimetype = 'audio/ogg; codecs=opus';
        payload.ptt = true;
      }

      const botJid = sock.user?.id ? sock.user.id.split(':')[0] + '@s.whatsapp.net' : null;
      if (botJid) await sock.sendMessage(botJid, payload);

      try { await react('✅'); } catch {}
    } catch (err) {
      logger.error(`[VV2] ❌ Failed: ${err.message}`);
      try { await react('❌'); } catch {}
    }
  },
};