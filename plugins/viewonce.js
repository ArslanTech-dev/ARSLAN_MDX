/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  👁️ VIEWONCE.JS — ARSLAN MDX · Premium View-Once Revealer        ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: vv, viewonce, reveal (Owner Only)                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { viewOnceCache } from '../handlers/message.js'; // 🔑 Cache Import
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

export const vv = {
    name: 'vv',
    aliases: ['viewonce', 'reveal'],
    ownerOnly: true, // 🔑 Owner Only
    async run(ctx) {
        try {
            const m = ctx.msg?.message || {};
            const ctxInfo = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo;
            const quoted = ctxInfo?.quotedMessage;

            if (!quoted) {
                return ctx.reply(
                    `> ❌ *${bold('USAGE')}*\n` +
                    `> ╰─➤ Reply karo kisi *View-Once* photo/video/voice pe.`
                );
            }

            try { await ctx.react('👁️'); } catch {}

            let buffer = null;
            let type = null;
            let mimetype = null;

            // 1. Cache Check
            const cached = viewOnceCache.get(ctxInfo.stanzaId);
            if (cached) {
                logger.info(`[VV] Cache HIT: ${ctxInfo.stanzaId}`);
                buffer = cached.buffer;
                type = cached.type;
                mimetype = cached.mimetype;
            } else {
                // 2. Fallback to Direct Download
                logger.warn(`[VV] Cache MISS: ${ctxInfo.stanzaId}. Trying fallback...`);
                let innerMsg = quoted;
                if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
                if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;
                if (innerMsg.viewOnceMessageV2Extension) innerMsg = innerMsg.viewOnceMessageV2Extension.message;

                type = Object.keys(innerMsg)[0];
                if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
                    return ctx.reply(`> ❌ Ye koi View-Once media nahi hai.`);
                }

                const fakeMsg = {
                    key: { remoteJid: ctx.from, id: ctxInfo.stanzaId, fromMe: false, participant: ctxInfo.participant || ctx.sender },
                    message: { [type]: innerMsg[type] }
                };

                buffer = await downloadMediaMessage(fakeMsg, 'buffer', {}, { logger, reuploadRequest: ctx.sock.updateMediaMessage });
                mimetype = innerMsg[type].mimetype;
            }

            if (!buffer || buffer.length === 0) throw new Error('Empty buffer.');

            const cleanType = type.replace('Message', '').toUpperCase();
            
            // 🎨 PREMIUM CAPTION
            const caption = 
                `┌─❍「 🪾 *${bold('VIEW-ONCE REVEALED')}* 」❍─┐\n` +
                `│ 📁 *Type :* ${cleanType}\n` +
                `│ 👤 *From :* @${ctx.sender.split('@')[0]}\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            if (type === 'imageMessage') await ctx.send({ image: buffer, caption });
            else if (type === 'videoMessage') await ctx.send({ video: buffer, caption });
            else if (type === 'audioMessage') await ctx.send({ audio: buffer, mimetype: mimetype || 'audio/ogg; codecs=opus', ptt: true });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VV] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            
            const errMsg = 
                `┌─❍「 ❌ *${bold('DOWNLOAD FAILED')}* 」❍─┐\n` +
                `│ ⚠️ Media expire ho chuki hai\n` +
                `│ ya delete kar di gayi hai.\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;
            await ctx.reply(errMsg);
        }
    }
};