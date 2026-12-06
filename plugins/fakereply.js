/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎭 FAKEREPLY.JS — ARSLAN MDX · Fake Quote & TTS Voice           ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import logger from '../utils/logger.js';

export const fakereply = {
    name: 'fakereply',
    aliases: ['fq', 'tts'],
    async run(ctx) {
        const text = ctx.args.join(' ');
        if (!text) return ctx.reply(`> 🎭 *USAGE*\n> ╰─➤ \`.fakereply <text>\``);

        try { await ctx.react('🎭'); } catch {}

        try {
            // 1. TTS Voice Note generate karo
            const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&q=${encodeURIComponent(text.slice(0, 180))}&tl=en`;
            const response = await fetch(ttsUrl);
            if (!response.ok) throw new Error('TTS download failed');
            const audioBuffer = Buffer.from(await response.arrayBuffer());

            // 2. Fake Quoted Object
            const fakeMsg = {
                key: { remoteJid: ctx.from, fromMe: false, participant: ctx.sender, id: `FAKE_${Date.now()}` },
                message: { conversation: text }
            };

            // 3. Send Fake Quote + Audio
            await ctx.send({
                audio: audioBuffer,
                mimetype: 'audio/mp4',
                ptt: true
            }, { quoted: fakeMsg });

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[FAKEREPLY] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *FAILED*\n> ╰─➤ ${err.message}`);
        }
    }
};