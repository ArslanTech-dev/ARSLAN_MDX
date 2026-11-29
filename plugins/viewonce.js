/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🐳 VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (v4 Fix)       ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: vv, viewonce, reveal                                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import logger from '../utils/logger.js';

export const vv = {
    name: 'vv',
    aliases: ['viewonce', 'reveal'],
    async run(ctx) {
        try {
            // 1. Context info nikaalo (reply wale message se)
            const m = ctx.msg?.message || {};
            const ctxInfo = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo;
            const quoted = ctxInfo?.quotedMessage;

            if (!quoted) {
                return ctx.reply(`> ❌ Reply karo kisi *View-Once* photo/video/voice pe.`);
            }

            try { await ctx.react('🐳'); } catch {}

            // 2. ViewOnce ko unwrap karo
            let innerMsg = quoted;
            if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
            if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;
            if (innerMsg.viewOnceMessageV2Extension) innerMsg = innerMsg.viewOnceMessageV2Extension.message;

            // 3. Media type check karo
            const type = Object.keys(innerMsg)[0]; // imageMessage, videoMessage, audioMessage
            if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
                return ctx.reply(`> ❌ Ye View-Once media nahi hai.`);
            }

            const mediaData = innerMsg[type];

            // 4. Download Message Taiyar karo
            const fakeMsg = {
                key: {
                    remoteJid: ctx.from,
                    id: ctxInfo.stanzaId,
                    fromMe: false,
                    participant: ctxInfo.participant || ctx.sender
                },
                message: { [type]: mediaData }
            };

            // 5. Download Media (Ultimate Fix)
            const buffer = await downloadMediaMessage(
                fakeMsg,
                'buffer',
                {},
                { 
                    logger, 
                    reuploadRequest: ctx.sock.updateMediaMessage // 🔑 Expired media ko wapis fetch karta hai
                }
            );

            const caption = 
                `> 🐳 *VIEW-ONCE REVEALED*\n` +
                `> ────────────────\n` +
                `> 📁 \`Type : ${type.replace('Message', '').toUpperCase()}\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            // 6. Type ke hisaab se send karo
            if (type === 'imageMessage') {
                await ctx.send({ image: buffer, caption });
            } else if (type === 'videoMessage') {
                await ctx.send({ video: buffer, caption });
            } else if (type === 'audioMessage') {
                await ctx.send({ audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VV] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            
            // Agar media waqai expire ho chuki ho
            await ctx.reply(`> ❌ *Error:*\n> ╰─➤ Media expired ya delete ho chuki hai.\n> ╰─➤ Naya View-Once message bhej kar try karein.`);
        }
    }
};