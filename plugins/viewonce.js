/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🐳 VIEWONCE.JS — ARSLAN MDX · View-Once Revealer (Final Fix)    ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: vv, viewonce, reveal                                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from 'redxbailays-v1';
import logger from '../utils/logger.js';

// ─── HELPER: Check if message is View-Once ───
function extractViewOnce(quoted) {
    try {
        if (!quoted) return null;

        let innerMsg = quoted;

        // Unwrap different view-once formats
        if (innerMsg.viewOnceMessage) innerMsg = innerMsg.viewOnceMessage.message;
        if (innerMsg.viewOnceMessageV2) innerMsg = innerMsg.viewOnceMessageV2.message;
        if (innerMsg.viewOnceMessageV2Extension) innerMsg = innerMsg.viewOnceMessageV2Extension.message;
        if (innerMsg.ephemeralMessage?.message) innerMsg = innerMsg.ephemeralMessage.message;

        if (innerMsg.imageMessage) return { type: 'image', data: innerMsg.imageMessage };
        if (innerMsg.videoMessage) return { type: 'video', data: innerMsg.videoMessage };
        if (innerMsg.audioMessage) return { type: 'audio', data: innerMsg.audioMessage };

        return null;
    } catch (err) {
        logger.error(`[VV] Extract error: ${err.message}`);
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const vv = {
    name: 'vv',
    aliases: ['viewonce', 'reveal'],
    async run(ctx) {
        try {
            // 1. Context info nikaalo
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

            // 2. Media extract karo
            const media = extractViewOnce(quoted);
            if (!media) {
                return ctx.reply(`> ❌ Ye koi View-Once media nahi hai.`);
            }

            // 3. Fake message object banayo (Download fix ke liye)
            const fakeMsg = {
                key: {
                    remoteJid: ctx.from,
                    id: ctxInfo.stanzaId,
                    fromMe: false,
                    participant: ctxInfo.participant || ctx.sender
                },
                message: { [`${media.type}Message`]: media.data }
            };

            // 4. Download media (Magic Fix: reuploadRequest)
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
                throw new Error('Empty buffer received');
            }

            // 5. Caption design
            const caption = 
                `> 🐳 *VIEW-ONCE REVEALED*\n` +
                `> ────────────────\n` +
                `> 📁 \`Type : ${media.type.toUpperCase()}\`\n` +
                `> 👤 \`From : @${ctx.sender.split('@')[0]}\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            // 6. Type ke hisaab se send karo
            if (media.type === 'image') {
                await ctx.send({ image: buffer, caption });
            } else if (media.type === 'video') {
                await ctx.send({ video: buffer, caption });
            } else if (media.type === 'audio') {
                await ctx.send({ 
                    audio: buffer, 
                    mimetype: 'audio/ogg; codecs=opus', 
                    ptt: true 
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VV] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            
            await ctx.reply(
                `> ❌ *DOWNLOAD FAILED*\n` +
                `> ────────────────\n` +
                `> Media expire ho chuki hai ya delete kar di gayi hai.\n` +
                `> ╰─➤ Naya View-Once bhej kar try karein.\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }
    }
};