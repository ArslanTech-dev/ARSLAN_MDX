import { downloadMediaMessage, normalizeMessageContent } from '@whiskeysockets/baileys'; // 🔑 Wapis Nicky Baileys
import { cleanJid } from '../utils/helper.js';
import logger from '../utils/logger.js';

const TRIGGERS = ['beautiful', '*', 'cute', 'oh', '🙂', 'nice', 'ok', '❤️', '😘', '❤', '😍', '🔥', '?', '👀', 'wow', '👍'];

function getContextInfo(msg) {
  const m = msg?.message || {};
  return m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || null;
}

export const viewonce2 = {
  name: 'viewonce2',
  aliases: [],
  noPrefix: true,
  requiresReply: true,
  triggers: TRIGGERS,

  async run(ctx) {
    const { sock, msg, sender, react } = ctx;
    const ctxInfo = getContextInfo(msg);
    if (!ctxInfo?.quotedMessage) return;

    const quoted = ctxInfo.quotedMessage;
    let innerMsg = normalizeMessageContent(quoted) || quoted;
    
    if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
    if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;

    let type = null;
    if (innerMsg.imageMessage) type = 'image';
    else if (innerMsg.videoMessage) type = 'video';
    else if (innerMsg.audioMessage) type = 'audio';
    if (!type) return;

    try { await react('📥'); } catch {}

    try {
      const fakeMsg = {
        key: { remoteJid: ctx.from, id: ctxInfo.stanzaId, fromMe: false, participant: ctxInfo.participant || sender },
        message: { [`${type}Message`]: innerMsg[`${type}Message`] }
      };

      const buffer = await downloadMediaMessage(fakeMsg, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });

      const caption = `> 🪾 *VIEW-ONCE RETRIEVED*\n> ────────────────\n> 📥 \`Type : ${type.toUpperCase()}\`\n> 👤 \`From : @${cleanJid(sender)}\`\n> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`;
      const payload = { caption, mentions: [sender] };
      
      if (type === 'image') payload.image = buffer;
      else if (type === 'video') payload.video = buffer;
      else if (type === 'audio') { payload.audio = buffer; payload.mimetype = 'audio/ogg; codecs=opus'; payload.ptt = true; }

      const botJid = sock.user?.id ? sock.user.id.split(':')[0] + '@s.whatsapp.net' : null;
      if (botJid) await sock.sendMessage(botJid, payload);

      try { await react('✅'); } catch {}
    } catch (err) {
      logger.error(`[VV2] ❌ Failed: ${err.message}`);
      try { await react('❌'); } catch {}
    }
  },
};