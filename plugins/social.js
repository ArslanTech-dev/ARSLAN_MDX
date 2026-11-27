/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📱 SOCIAL.JS — ARSLAN MDX · Instagram & Facebook Downloader     ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: instagram (ig), facebook (fb)                         ║
 * ║  API: Dave Tech APIs (Free)                                      ║
 * ║  Style: Simple Media + Clean Caption                             ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const DAVE_API = 'https://obitotechapis.devs.surf/downloader';

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART MEDIA EXTRACTOR (Images & Videos dhoondhne ke liye)
// ═══════════════════════════════════════════════════════════════════
function extractMediaUrls(obj, urls = new Set()) {
    if (!obj) return urls;

    if (typeof obj === 'string') {
        const isMedia = obj.startsWith('http') && (
            obj.includes('.mp4') || obj.includes('.jpg') || 
            obj.includes('.jpeg') || obj.includes('.png') || 
            obj.includes('video') || obj.includes('image')
        );
        if (isMedia) urls.add(obj);
        return urls;
    }

    if (Array.isArray(obj)) {
        for (const item of obj) extractMediaUrls(item, urls);
        return urls;
    }

    if (typeof obj === 'object') {
        for (const key of Object.keys(obj)) {
            // Common keys ko pehle check karo
            if (['url', 'video', 'image', 'download', 'link', 'src', 'hd', 'sd'].includes(key)) {
                extractMediaUrls(obj[key], urls);
            } else {
                extractMediaUrls(obj[key], urls);
            }
        }
    }
    return urls;
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN LOGIC (Shared for IG & FB)
// ═══════════════════════════════════════════════════════════════════
async function downloadSocialMedia(ctx, url, platform, endpoint) {
    let waitMsg;
    try {
        waitMsg = await ctx.reply(`> ⏳ *Downloading ${platform} Media...*`);
        await ctx.react('⏳');
    } catch (e) {}

    try {
        // API Call
        const res = await axios.get(`${DAVE_API}/${endpoint}`, {
            params: { url: url },
            timeout: 25000,
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        // Smart extraction se saari images/videos nikaalo
        const mediaSet = extractMediaUrls(res.data);
        const mediaUrls = Array.from(mediaSet);

        if (mediaUrls.length === 0) {
            throw new Error('No media found in API response.');
        }

        // Wait message delete karo
        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

        await ctx.reply(`> 📥 *Found ${mediaUrls.length} media file(s). Sending...*`);

        // Har media file bhejo (Max 10 taake spam na ho)
        const toSend = mediaUrls.slice(0, 10);
        
        for (const mediaUrl of toSend) {
            const isVideo = mediaUrl.includes('.mp4') || mediaUrl.includes('video');
            
            try {
                if (isVideo) {
                    await ctx.send({
                        video: { url: mediaUrl },
                        mimetype: 'video/mp4',
                        caption: `> © powered by ARSLAN MD 🖤`
                    });
                } else {
                    await ctx.send({
                        image: { url: mediaUrl },
                        caption: `> © powered by ARSLAN MD 🖤`
                    });
                }
                // Chota delay taake WhatsApp block na kare
                await new Promise(r => setTimeout(r, 1500));
            } catch (mediaErr) {
                logger.warn(`[${platform}] Failed to send one media item. Trying buffer...`);
                try {
                    const bufferRes = await axios.get(mediaUrl, { responseType: 'arraybuffer', timeout: 20000 });
                    const buffer = Buffer.from(bufferRes.data);
                    if (isVideo) {
                        await ctx.send({ video: buffer, mimetype: 'video/mp4', caption: `> © powered by ARSLAN MD 🖤` });
                    } else {
                        await ctx.send({ image: buffer, caption: `> © powered by ARSLAN MD 🖤` });
                    }
                } catch (e) {
                    logger.error(`[${platform}] Buffer fallback failed.`);
                }
            }
        }

        try { await ctx.react('✅'); } catch {}

    } catch (err) {
        logger.error(`[${platform}] Error: ${err.message}`);
        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
        try { await ctx.react('❌'); } catch {}
        
        await ctx.reply(`> ❌ *Failed*\n> ╰─➤ ${err.message}\n> ╰─➤ Make sure the link is public.`);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 📦 COMMANDS
// ═══════════════════════════════════════════════════════════════════

// 1. INSTAGRAM (.ig)
export const instagram = {
    name: 'instagram',
    aliases: ['ig', 'insta', 'reel'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || !url.includes('instagram.com')) {
            return ctx.reply(`> 📸 *USAGE*\n> ╰─➤ \`.instagram <reel_or_post_link>\``);
        }
        await downloadSocialMedia(ctx, url, 'Instagram', 'instagram');
    }
};

// 2. FACEBOOK (.fb)
export const facebook = {
    name: 'facebook',
    aliases: ['fb', 'fbdl'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || (!url.includes('facebook.com') && !url.includes('fb.watch'))) {
            return ctx.reply(`> 📘 *USAGE*\n> ╰─➤ \`.facebook <video_link>\``);
        }
        await downloadSocialMedia(ctx, url, 'Facebook', 'facebook');
    }
};