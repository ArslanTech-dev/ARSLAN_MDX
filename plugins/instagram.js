/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  📸 INSTAGRAM.JS — ARSLAN MDX · Instagram Downloader             ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: instagram, ig, insta, reel                            ║
 * ║  API: Dave Tech APIs (No Watermark)                              ║
 * ║  Features: Audio Fixed (Buffer), Ultra Premium Caption           ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import logger from '../utils/logger.js';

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

const DAVE_API = 'https://obitotechapis.devs.surf/downloader/instagram';

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART EXTRACTOR (Video Link + Details)
// ═══════════════════════════════════════════════════════════════════
function findVideoUrl(obj) {
    if (!obj) return null;

    if (typeof obj === 'string') {
        if (obj.startsWith('http') && (obj.includes('.mp4') || obj.includes('video') || obj.includes('instagram') || obj.includes('cdninstagram'))) {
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
        const keysToCheck = ['video', 'url', 'play', 'download', 'hd', 'sd', 'videoUrl', 'video_url', 'link'];
        for (const key of keysToCheck) {
            if (obj[key]) {
                const found = findVideoUrl(obj[key]);
                if (found) return found;
            }
        }

        for (const key of Object.keys(obj)) {
            const found = findVideoUrl(obj[key]);
            if (found) return found;
        }
    }
    return null;
}

function extractDetails(obj) {
    let title = 'Instagram Reel';
    let author = 'Instagram User';

    try {
        const str = JSON.stringify(obj);
        const titleMatch = str.match(/"title"\s*:\s*"([^"]+)"/i) || str.match(/"caption"\s*:\s*"([^"]+)"/i);
        const authorMatch = str.match(/"author"\s*:\s*"([^"]+)"/i) || str.match(/"username"\s*:\s*"([^"]+)"/i) || str.match(/"user"\s*:\s*"([^"]+)"/i);

        if (titleMatch && titleMatch[1]) title = titleMatch[1].replace(/\\n/g, ' ');
        if (authorMatch && authorMatch[1]) author = authorMatch[1];
    } catch (e) {}

    return { title, author };
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const instagram = {
    name: 'instagram',
    aliases: ['ig', 'insta', 'reel'],
    async run(ctx) {
        const url = ctx.args[0];

        if (!url || !url.includes('instagram.com')) {
            return ctx.reply(
                `> 📸 *${bold('USAGE')}*\n` +
                `> ╰─➤ \`.instagram <reel_or_post_link>\``
            );
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> ⏳ *${bold('Downloading Instagram Media...')}*`);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            // 1. Call Dave Tech API
            const res = await axios.get(DAVE_API, {
                params: { url: url },
                timeout: 20000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            const videoUrl = findVideoUrl(res.data);
            if (!videoUrl) {
                throw new Error('Video link not found in API response.');
            }

            const { title, author } = extractDetails(res.data);

            // Delete wait message
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 2. ULTRA PREMIUM BOX CAPTION
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋📸 *${bold('INSTAGRAM DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${title.substring(0, 35)}
┇◆┋👤 *Author:* ${author}
┇◆┋🎧 *Audio:* ✅ Included
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 3. BUFFER DOWNLOAD (Audio Fix)
            try {
                const videoRes = await axios.get(videoUrl, { 
                    responseType: 'arraybuffer', 
                    timeout: 45000,
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const videoBuffer = Buffer.from(videoRes.data);

                await ctx.send({
                    video: videoBuffer,
                    mimetype: 'video/mp4',
                    caption: caption
                });
            } catch (bufferErr) {
                logger.warn(`[INSTAGRAM] Buffer failed, trying URL method...`);
                await ctx.send({
                    video: { url: videoUrl },
                    mimetype: 'video/mp4',
                    caption: caption
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[INSTAGRAM] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ API Error or Video is private.\n` +
                `> ╰─➤ Make sure the link is public and try again.`
            );
        }
    }
};