/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🖼️ CAROUSEL.JS — ARSLAN MDX · Swipeable Image Album             ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { generateWAMessageContent, generateWAMessageFromContent, generateMessageID } from '@whiskeysockets/baileys';
import logger from '../utils/logger.js';

export const carousel = {
    name: 'carousel',
    aliases: ['album', 'cards'],
    async run(ctx) {
        const input = ctx.args.join(' ');
        const urls = input.split(',').map(u => u.trim()).filter(u => u.startsWith('http'));

        if (urls.length === 0) {
            return ctx.reply(`> 🖼️ *USAGE*\n> ╰─➤ \`.carousel url1, url2, url3\``);
        }

        if (urls.length > 10) urls.length = 10; // Max 10 cards

        await ctx.reply(`> ⏳ *Creating Carousel with ${urls.length} cards...*`);

        try {
            const cards = [];
            for (let i = 0; i < urls.length; i++) {
                const content = await generateWAMessageContent({ image: { url: urls[i] } }, { upload: ctx.sock.waUploadToServer });
                
                cards.push({
                    header: { title: `Image ${i + 1}`, subtitle: '', imageMessage: content.imageMessage, hasMediaAttachment: true },
                    body: { text: `Card ${i + 1} of ${urls.length}` },
                    footer: { text: 'ARSLAN MDX' },
                    nativeFlowMessage: {
                        buttons: [{
                            name: 'quick_reply',
                            buttonParamsJson: JSON.stringify({ display_text: 'Swipe Next', id: `card_${i}` })
                        }]
                    }
                });
            }

            const msg = generateWAMessageFromContent(ctx.from, {
                interactiveMessage: {
                    header: { hasMediaAttachment: false },
                    body: { text: 'Swipe to browse images' },
                    footer: { text: 'Powered by ARSLAN MDX' },
                    carouselMessage: { cards }
                }
            }, { userJid: ctx.from, messageId: generateMessageID() });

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
            await ctx.react('✅');
        } catch (err) {
            logger.error(`[CAROUSEL] Error: ${err.message}`);
            await ctx.react('❌');
            await ctx.reply(`> ❌ *FAILED*\n> ╰─➤ ${err.message}`);
        }
    }
};