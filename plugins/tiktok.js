/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎬 TIKTOK.JS — ARSLAN MDX · TikTok Downloader (Dave Tech API)   ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Command: tiktok (tt, ttdl)                                      ║
 * ║  Style: Simple Video + Clean Caption                             ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const DAVE_API = 'https://obitotechapis.devs.surf';

// ═══════════════════════════════════════════════════════════════════
// 🛠️ HELPER: Smart Extractor (Dhoond kar nikal lega video link)
// ═══════════════════════════════════════════════════════════════════
function findVideoUrl(obj) {
    if (!obj) return null;
    if (typeof obj === 'string') {
        // Agar string mp4 ya video link lagti hai
        if (obj.startsWith('http') && (obj.includes('.mp4') || obj.includes('video') || obj.includes('tiktok'))) {
            return obj;
        }
    }
    if (Array.isArray(obj)) {
        for (const item of obj) {
            const found = findVideoUrl(item);
            if (found) return found;
        }
    }
    if (typeof obj === 'object') {
        // Pehle common keys check karo
        if (obj.video) return findVideoUrl(obj.video);
        if (obj.url && typeof obj.url === 'string' && obj.url.startsWith('http')) return obj.url;
        if (obj.play && typeof obj.play === 'string' && obj.play.startsWith('http')) return obj.play;
        if (obj.download && typeof obj.download === 'string' && obj.download.startsWith('http')) return obj.download;
        if (obj.videoUrl && typeof obj.videoUrl === 'string') return obj.videoUrl;

        // Agar upar nahi mila, toh object ke andar search karo
        for (const key of Object.keys(obj)) {
            const found = findVideoUrl(obj[key]);
            if (found) return found;
        }
    }
    return null;
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const tiktok = {
    name: 'tiktok',
    aliases: ['tt', 'ttdl'],
    async run(ctx) {
        const url = ctx.args[0];

        if (!url || !url.includes('tiktok.com')) {
            return ctx.reply(`> 🎬 *USAGE*\n> ╰─➤ \`.tiktok <tiktok_link>\``);
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> ⏳ *Downloading TikTok...*`);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            // Dave Tech API Call
            const res = await axios.get(`${DAVE_API}/downloader/tiktok`, {
                params: { url: url },
                timeout: 20000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            // Smart extraction se video link nikaalo
            const videoUrl = findVideoUrl(res.data);

            if (!videoUrl) {
                throw new Error('Video link not found in API response.');
            }

            // Wait message delete karo
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // Video Send karo (URL method)
            try {
                await ctx.send({
                    video: { url: videoUrl },
                    mimetype: 'video/mp4',
                    caption: `> © powered by ARSLAN MD 🖤`
                });
            } catch (sendErr) {
                logger.warn(`[TIKTOK] URL send failed, trying Buffer...`);
                
                // Agar URL method fail ho, toh Buffer se bhejo
                const bufferRes = await axios.get(videoUrl, { responseType: 'arraybuffer', timeout: 30000 });
                await ctx.send({
                    video: Buffer.from(bufferRes.data),
                    mimetype: 'video/mp4',
                    caption: `> © powered by ARSLAN MD 🖤`
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[TIKTOK] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            
            await ctx.reply(`> ❌ *Failed*\n> ╰─➤ API Error or Video is private.\n> ╰─➤ Please try another link.`);
        }
    }
};