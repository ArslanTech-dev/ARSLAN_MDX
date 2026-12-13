/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎬 TIKTOK.JS — ARSLAN MDX · TikTok Downloader                   ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Command: tiktok (tt, ttdl)                                      ║
 * ║  Style: Premium Box Caption + Audio Buffer Fix                   ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const DAVE_API = 'https://obitotechapis.devs.surf';

// ═══════════════════════════════════════════════════════════════════
// 🔤 BOLD SERIF FONT
// ═══════════════════════════════════════════════════════════════════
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
// 🛠️ HELPER: Smart Extractor (Video, Title, Author)
// ═══════════════════════════════════════════════════════════════════
function findVideoUrl(obj) {
    if (!obj) return null;
    if (typeof obj === 'string') {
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
        if (obj.video) return findVideoUrl(obj.video);
        if (obj.url && typeof obj.url === 'string' && obj.url.startsWith('http')) return obj.url;
        if (obj.play && typeof obj.play === 'string' && obj.play.startsWith('http')) return obj.play;
        if (obj.download && typeof obj.download === 'string' && obj.download.startsWith('http')) return obj.download;
        if (obj.videoUrl && typeof obj.videoUrl === 'string') return obj.videoUrl;

        for (const key of Object.keys(obj)) {
            const found = findVideoUrl(obj[key]);
            if (found) return found;
        }
    }
    return null;
}

// API response se title aur author dhoondhne ke liye
function extractDetails(obj) {
    let title = 'TikTok Video';
    let author = 'TikTok User';

    try {
        const str = JSON.stringify(obj);
        const titleMatch = str.match(/"title"\s*:\s*"([^"]+)"/i) || str.match(/"desc"\s*:\s*"([^"]+)"/i);
        const authorMatch = str.match(/"author"\s*:\s*"([^"]+)"/i) || str.match(/"nickname"\s*:\s*"([^"]+)"/i);

        if (titleMatch && titleMatch[1]) title = titleMatch[1];
        if (authorMatch && authorMatch[1]) author = authorMatch[1];
    } catch (e) {}

    return { title, author };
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
            return ctx.reply(`> 🎬 *${bold('USAGE')}*\n> ╰─➤ \`.tiktok <tiktok_link>\``);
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

            const videoUrl = findVideoUrl(res.data);
            if (!videoUrl) throw new Error('Video link not found in API response.');

            const { title, author } = extractDetails(res.data);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 PREMIUM BOX CAPTION (Exact same as requested)
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🎬 *${bold('TIKTOK DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${title.substring(0, 35)}
┇◆┋👤 *Author:* ${author}
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 BUFFER DOWNLOAD (Audio Fix)
            try {
                const bufferRes = await axios.get(videoUrl, { 
                    responseType: 'arraybuffer', 
                    timeout: 40000,
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const videoBuffer = Buffer.from(bufferRes.data);

                await ctx.send({
                    video: videoBuffer,
                    mimetype: 'video/mp4',
                    caption: caption
                });
            } catch (bufferErr) {
                // Fallback to URL if buffer fails
                await ctx.send({
                    video: { url: videoUrl },
                    mimetype: 'video/mp4',
                    caption: caption
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[TIKTOK] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ API Error or Video is private.\n> ╰─➤ Please try another link.`);
        }
    }
};