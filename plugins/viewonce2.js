/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🪾 VIEWONCE2.JS — ARSLAN MDX · Stealth ViewOnce (Owner Only)    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage, normalizeMessageContent } from '@whiskeysockets/baileys';
import { viewOnceCache } from '../handlers/message.js'; // 🔑 Cache Import
import { cleanJid } from '../utils/helper.js';
import logger from '../utils/logger.js';

const BOLD = {
  '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒','5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗',
  'A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉',
  'K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓',
  'U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙',
  'a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣',
  'k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭',
  'u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳',
};
const bold = (s) => String(s).replace(/[0-9A-Za-z]/g, (c) => BOLD[c] || c);

const TRIGGERS = ['beautiful', '*', 'cute', 'oh', '🙂', 'nice', 'ok', '❤️', '😘', '❤', '😍', '🔥', '?', '👀', 'wow', '👍', 'okay', 'okk'];

function getContextInfo(msg) {
  const m = msg?.message || {};
  return m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || null;
}

export const viewonce2 = {
    name: 'viewonce2',
    aliases: [],
    noPrefix: true,
    requiresReply: true,
    ownerOnly: true, // 🔑 Owner Only
    triggers: TRIGGERS,

    async run(ctx) {
        const { sock, msg, sender, react } = ctx;
        const ctxInfo = getContextInfo(msg);
        if (!ctxInfo?.quotedMessage) return;

        const quoted = ctxInfo.quotedMessage;
        let buffer = null;
        let type = null;
        let mimetype = null;

        try {
            // 1. Cache Check
            const cached = viewOnceCache.get(ctxInfo.stanzaId);
            if (cached) {
                buffer = cached.buffer;
                type = cached.type;
                mimetype = cached.mimetype;
            } else {
                // 2. Fallback Download
                let innerMsg = normalizeMessageContent(quoted) || quoted;
                if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
                if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;

                type = Object.keys(innerMsg)[0];
                if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return;

                const fakeMsg = {
                    key: { remoteJid: ctx.from, id: ctxInfo.stanzaId, fromMe: false, participant: ctxInfo.participant || sender },
                    message: { [type]: innerMsg[type] }
                };

                buffer = await downloadMediaMessage(fakeMsg, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
                mimetype = innerMsg[type].mimetype;
            }

            if (!buffer || buffer.length === 0) return;

            try { await react('📥'); } catch {}

            const cleanType = type.replace('Message', '').toUpperCase();
            
            // 🎨 PREMIUM CAPTION (For Owner's DM)
            const caption = 
                `┌─❍「 🪾 *${bold('STEALTH RETRIEVED')}* 」❍─┐\n` +
                `│ 📁 *Type :* ${cleanType}\n` +
                `│ 👤 *From :* @${cleanJid(sender)}\n` +
                `│ 🕒 *Time :* ${new Date().toLocaleTimeString()}\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            const payload = { caption, mentions: [sender] };
            if (type === 'imageMessage') payload.image = buffer;
            else if (type === 'videoMessage') payload.video = buffer;
            else if (type === 'audioMessage') { payload.audio = buffer; payload.mimetype = mimetype || 'audio/ogg; codecs=opus'; payload.ptt = true; }

            // Send to Owner's Self-Chat
            const botJid = sock.user?.id ? sock.user.id.split(':')[0] + '@s.whatsapp.net' : null;
            if (botJid) await sock.sendMessage(botJid, payload);

            try { await react('✅'); } catch {}
            
        } catch (err) {
            logger.error(`[VV2] ❌ Failed: ${err.message}`);
            try { await react('❌'); } catch {}
        }
    },
};