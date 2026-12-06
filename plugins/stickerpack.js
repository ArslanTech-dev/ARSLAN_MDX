/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📦 STICKERPACK.JS — ARSLAN MDX · Hidden Sticker Pack Creator    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { prepareWAMessageMedia, generateWAMessageFromContent, generateMessageID, proto } from '@whiskeysockets/baileys';
import crypto from 'crypto';
import logger from '../utils/logger.js';

// Colors Palette
const PACK_COLORS = [
  { name: 'Red', r: 220, g: 0, b: 0 }, { name: 'Yellow', r: 255, g: 210, b: 0 },
  { name: 'Green', r: 0, g: 180, b: 70 }, { name: 'Blue', r: 0, g: 110, b: 220 },
  { name: 'Purple', r: 150, g: 50, b: 200 }, { name: 'Orange', r: 255, g: 120, b: 0 },
];

export const stickerpack = {
    name: 'stickerpack',
    aliases: ['pack', 'createpack'],
    async run(ctx) {
        let sharp = null;
        try { sharp = (await import('sharp')).default; } catch { 
            return ctx.reply(`> ❌ *ERROR*\n> ╰─➤ \`sharp\` package missing. Run: npm install sharp`); 
        }

        try { await ctx.react('📦'); } catch {}

        try {
            const stickers = [];
            let packMedia = null;

            // Generate 6 solid color stickers
            for (const color of PACK_COLORS) {
                const webp = await sharp({ 
                    create: { width: 512, height: 512, channels: 4, background: { r: color.r, g: color.g, b: color.b, alpha: 1 } } 
                }).webp({ quality: 90 }).toBuffer();

                const media = await prepareWAMessageMedia({ sticker: webp, mimetype: 'image/webp' }, { upload: ctx.sock.waUploadToServer });
                if (!packMedia) packMedia = media.stickerMessage;

                stickers.push({ 
                    fileName: `${crypto.randomUUID()}.webp`, 
                    isAnimated: false, 
                    emojis: [''], 
                    accessibilityLabel: color.name, 
                    isLottie: false, 
                    mimetype: 'image/webp' 
                });
            }

            // Create Sticker Pack Message
            const pack = proto.Message.StickerPackMessage.fromObject({
                stickerPackId: crypto.randomUUID(), 
                name: 'ARSLAN MDX Colors', 
                publisher: 'Arslan Tech', 
                stickers,
                fileLength: packMedia.fileLength, 
                fileSha256: packMedia.fileSha256, 
                fileEncSha256: packMedia.fileEncSha256,
                mediaKey: packMedia.mediaKey, 
                directPath: packMedia.directPath, 
                contextInfo: {},
                packDescription: 'Colors pack by ARSLAN MDX', 
                mediaKeyTimestamp: packMedia.mediaKeyTimestamp,
                stickerPackSize: packMedia.fileLength, 
                stickerPackOrigin: 2,
            });

            const msg = generateWAMessageFromContent(ctx.from, { stickerPackMessage: pack }, { userJid: ctx.sender, messageId: generateMessageID() });

            await ctx.sock.relayMessage(ctx.from, msg.message, {
                messageId: msg.key.id,
                additionalNodes: [{
                    tag: 'biz', attrs: {}, content: [{
                        tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [
                            { tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }
                        ]
                    }]
                }]
            });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[STICKERPACK] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *FAILED*\n> ╰─➤ ${err.message}`);
        }
    }
};