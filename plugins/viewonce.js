/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🐳 VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (v4 Fix)       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from 'redxbailays-v1'; // 🔑 Naya Package
import logger from '../utils/logger.js';

export const vv = {
    name: 'vv',
    aliases: ['viewonce', 'reveal'],
    async run(ctx) {
        try {
            const m = ctx.msg?.message || {};
            const ctxInfo = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo;
            const quoted = ctxInfo?.quotedMessage;

            if (!quoted) {
                return ctx.reply(`> ❌ Reply karo kisi *View-Once* photo/video/voice pe.`);
            }

            try { await ctx.react('🐳'); } catch {}

            let innerMsg = quoted;
            if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
            if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;
            if (innerMsg.viewOnceMessageV2Extension) innerMsg = innerMsg.viewOnceMessageV2Extension.message;

            const type = Object.keys(innerMsg)[0];
            if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
                return ctx.reply(`> ❌ Ye View-Once media nahi hai.`);
            }

            const mediaData = innerMsg[type];

            const fakeMsg = {
                key: {
                    remoteJid: ctx.from,
                    id: ctxInfo.stanzaId,
                    fromMe: false,
                    participant: ctxInfo.participant || ctx.sender
                },
                message: { [type]: mediaData }
            };

            const buffer = await downloadMediaMessage(
                fakeMsg,
                'buffer',
                {},
                { 
                    logger, 
                    reuploadRequest: ctx.sock.updateMediaMessage
                }
            );

            const caption = 
                `> 💻 *VIEW-ONCE REVEALED*\n` +
                `> ────────────────\n` +
                `> 📁 \`Type : ${type.replace('Message', '').toUpperCase()}\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            if (type === 'imageMessage') await ctx.send({ image: buffer, caption });
            else if (type === 'videoMessage') await ctx.send({ video: buffer, caption });
            else if (type === 'audioMessage') await ctx.send({ audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VV] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *Error:*\n> ╰─➤ Media expired ya delete ho chuki hai.`);
        }
    }
};