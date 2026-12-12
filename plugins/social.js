/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📱 SOCIAL.JS — ARSLAN MDX · Instagram & Facebook Downloader     ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: instagram (ig), facebook (fb)                         ║
 * ║  Features: No Watermark, Audio Fixed, Premium UI                 ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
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

// ═══════════════════════════════════════════════════════════════════
// 🌐 API FETCHING LOGIC (Dave Tech + Siputzx Fallback)
// ═══════════════════════════════════════════════════════════════════
async function getInstagramData(url) {
    // 1. Try Dave Tech API
    try {
        const res = await axios.get(`https://obitotechapis.devs.surf/downloader/instagram`, { params: { url }, timeout: 15000 });
        const data = res.data;
        if (data) {
            let mediaUrl = data.result?.url || data.url || data.video || (Array.isArray(data.result) ? data.result[0]?.url : null);
            if (mediaUrl) {
                return {
                    url: mediaUrl,
                    author: data.result?.author || data.author || 'Instagram User',
                    title: data.result?.title || 'Instagram Reel'
                };
            }
        }
    } catch (e) { logger.warn(`[IG] Dave Tech failed, trying fallback...`); }

    // 2. Fallback: Siputzx API (Highly Reliable & No Watermark)
    try {
        const res = await axios.get(`https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(url)}`, { timeout: 15000 });
        const data = res.data;
        if (data?.data && Array.isArray(data.data) && data.data.length > 0) {
            return {
                url: data.data[0].url, // Siputzx returns high quality video with audio
                author: 'Instagram User',
                title: 'Instagram Reel'
            };
        }
    } catch (e) { logger.warn(`[IG] Siputzx failed too.`); }

    throw new Error('Could not fetch Instagram video. Link might be private.');
}

async function getFacebookData(url) {
    // Siputzx Fallback for FB (Highly Reliable)
    try {
        const res = await axios.get(`https://api.siputzx.my.id/api/d/fbdl?url=${encodeURIComponent(url)}`, { timeout: 15000 });
        const data = res.data;
        let videoUrl = data?.data?.url || data?.data?.hd || data?.data?.sd;
        if (videoUrl) {
            return {
                url: videoUrl,
                author: 'Facebook User',
                title: 'Facebook Video'
            };
        }
    } catch (e) { logger.warn(`[FB] Siputzx failed.`); }

    throw new Error('Could not fetch Facebook video.');
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN LOGIC
// ═══════════════════════════════════════════════════════════════════
async function downloadMedia(ctx, url, platform, type) {
    let waitMsg;
    try {
        waitMsg = await ctx.reply(`> ⏳ *${bold('Downloading')} ${platform} Media...*`);
        await ctx.react('⏳');
    } catch (e) {}

    try {
        // Data fetch karo
        let mediaData;
        if (type === 'instagram') mediaData = await getInstagramData(url);
        else mediaData = await getFacebookData(url);

        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

        // 🎨 PREMIUM CAPTION
        const caption = 
            `┌─❍「 ${platform === 'Instagram' ? '📸' : '📘'} *${bold(platform.toUpperCase())}* 」❍─┐\n` +
            `│ 👤 *Author :* ${mediaData.author}\n` +
            `│ 📝 *Title  :* ${mediaData.title}\n` +
            `│ 🎧 *Audio  :* Included\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        // 🚀 BUFFER FIX (Taake audio drop na ho)
        try {
            const videoRes = await axios.get(mediaData.url, { 
                responseType: 'arraybuffer', 
                timeout: 30000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            const videoBuffer = Buffer.from(videoRes.data);

            await ctx.send({
                video: videoBuffer,
                mimetype: 'video/mp4',
                caption: caption
            });
        } catch (bufferErr) {
            // Agar buffer fail ho, toh URL se try karo (Fallback)
            await ctx.send({
                video: { url: mediaData.url },
                mimetype: 'video/mp4',
                caption: caption
            });
        }

        try { await ctx.react('✅'); } catch {}

    } catch (err) {
        logger.error(`[${platform}] Error: ${err.message}`);
        if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
        try { await ctx.react('❌'); } catch {}

        await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ ${err.message}`);
    }
}

// ═══════════════════════════════════════════════════════════════════
// 📦 COMMANDS
// ═══════════════════════════════════════════════════════════════════

export const instagram = {
    name: 'instagram',
    aliases: ['ig', 'insta', 'reel'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || !url.includes('instagram.com')) {
            return ctx.reply(`> 📸 *${bold('USAGE')}*\n> ╰─➤ \`.instagram <reel_or_post_link>\``);
        }
        await downloadMedia(ctx, url, 'Instagram', 'instagram');
    }
};

export const facebook = {
    name: 'facebook',
    aliases: ['fb', 'fbdl'],
    async run(ctx) {
        const url = ctx.args[0];
        if (!url || (!url.includes('facebook.com') && !url.includes('fb.watch'))) {
            return ctx.reply(`> 📘 *${bold('USAGE')}*\n> ╰─➤ \`.facebook <video_link>\``);
        }
        await downloadMedia(ctx, url, 'Facebook', 'facebook');
    }
};