/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  👁️ VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (Ultimate)     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from 'redxbailays-v1';
import logger from '../utils/logger.js';

export const vv = {
    name: 'vv',
    aliases: ['viewonce', 'reveal'],
    async run(ctx) {
        try {
            const m = ctx.msg?.message || {};
            const ctxInfo = 
                m.extendedTextMessage?.contextInfo || 
                m.imageMessage?.contextInfo || 
                m.videoMessage?.contextInfo;
            
            const quoted = ctxInfo?.quotedMessage;

            if (!quoted) {
                return ctx.reply(`> ❌ Reply karo kisi *View-Once* photo/video/voice pe.`);
            }

            try { await ctx.react('🐳'); } catch {}

            // 🔑 Media Extract aur Unwrap (AssociatedChildMessage handled)
            let innerMsg = quoted;
            const unwrap = (c) => {
                if (!c) return c;
                if (c.viewOnceMessage?.message) return unwrap(c.viewOnceMessage.message);
                if (c.viewOnceMessageV2?.message) return unwrap(c.viewOnceMessageV2.message);
                if (c.viewOnceMessageV2Extension?.message) return unwrap(c.viewOnceMessageV2Extension.message);
                if (c.ephemeralMessage?.message) return unwrap(c.ephemeralMessage.message);
                if (c.associatedChildMessage?.message) return unwrap(c.associatedChildMessage.message);
                return c;
            };
            
            innerMsg = unwrap(innerMsg);

            let type = null;
            let mediaData = null;
            
            if (innerMsg.imageMessage) { type = 'image'; mediaData = innerMsg.imageMessage; }
            else if (innerMsg.videoMessage) { type = 'video'; mediaData = innerMsg.videoMessage; }
            else if (innerMsg.audioMessage) { type = 'audio'; mediaData = innerMsg.audioMessage; }
            
            if (!type) {
                return ctx.reply(`> ❌ Ye koi View-Once media nahi hai.`);
            }

            // 🔑 Fake Message Structure (reuploadRequest ke liye zaroori fields)
            const fakeMsg = {
                key: {
                    remoteJid: ctx.from,
                    id: ctxInfo.stanzaId,
                    fromMe: false,
                    participant: ctxInfo.participant || ctx.sender
                },
                message: { [`${type}Message`]: mediaData },
                pushName: 'Arslan MDX',
                messageTimestamp: Math.floor(Date.now() / 1000)
            };

            // 🔑 Media Download with Re-upload Request
            const buffer = await downloadMediaMessage(
                fakeMsg,
                'buffer',
                {},
                { 
                    logger, 
                    reuploadRequest: ctx.sock.updateMediaMessage 
                }
            );

            if (!buffer || buffer.length === 0) {
                throw new Error('Empty buffer');
            }

            const caption = 
                `> 🔓 *VIEW-ONCE REVEALED*\n` +
                `> ────────────────\n` +
                `> 📁 \`Type : ${type.toUpperCase()}\`\n` +
                `> 👤 \`From : @${ctx.sender.split('@')[0]}\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            if (type === 'image') await ctx.send({ image: buffer, caption });
            else if (type === 'video') await ctx.send({ video: buffer, caption });
            else if (type === 'audio') await ctx.send({ audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VV] ❌ Actual Error: ${err.stack || err.message}`);
            try { await ctx.react('❌'); } catch {}
            
            await ctx.reply(
                `> ❌ *DOWNLOAD FAILED*\n` +
                `> ────────────────\n` +
                `> ${err.message}\n` +
                `> ╰─➤ Agar session purani hai, toh bot ko dobara pair karein.\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }
    }
};