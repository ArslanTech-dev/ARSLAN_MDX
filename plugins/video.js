/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎬 VIDEO.JS — ARSLAN MDX · YouTube Video Downloader             ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: video, ytv, ytmp4, mp4                                ║
 * ║  API: Dave Tech APIs (/downloader/ytv)                           ║
 * ║  Features: Quality Selector, Audio Fixed (Buffer), Premium UI    ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import yts from 'yt-search';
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

const DAVE_YT_API = 'https://obitotechapis.devs.surf/downloader/ytv';

// ═══════════════════════════════════════════════════════════════════
// 🛠️ SMART EXTRACTOR (Video Link & Info)
// ═══════════════════════════════════════════════════════════════════
function findVideoUrl(obj) {
    if (!obj) return null;

    if (typeof obj === 'string') {
        if (obj.startsWith('http') && (obj.includes('.mp4') || obj.includes('video') || obj.includes('googlevideo'))) {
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
        const keysToCheck = ['video', 'url', 'download', 'hd', 'sd', 'videoUrl', 'video_url', 'link', 'downloadUrl'];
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

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const video = {
    name: 'video',
    aliases: ['ytv', 'ytmp4', 'mp4'],
    async run(ctx) {
        let args = [...ctx.args];
        let quality = '360';

        // Check karo agar last arg quality hai (360, 720, 1080)
        if (args.length > 0 && ['360', '720', '1080'].includes(args[args.length - 1])) {
            quality = args.pop();
        }

        const query = args.join(' ').trim();

        if (!query) {
            return ctx.reply(
                `> 🎬 *${bold('USAGE')}*\n` +
                `> ╰─➤ \`.video <video_name_or_url> [360/720/1080]\`\n` +
                `> ╰─➤ \`Ex: .video Kesariya 720\``
            );
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING VIDEO...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            let videoUrl = '';
            let videoTitle = '';
            let videoAuthor = 'YouTube';
            let videoThumbnail = '';

            // 1. Agar URL hai toh direct use karo, warna YouTube search
            if (query.includes('youtube.com') || query.includes('youtu.be')) {
                videoUrl = query;
                videoTitle = 'YouTube Video';
            } else {
                const searchRes = await yts(query);
                if (!searchRes.videos || searchRes.videos.length === 0) {
                    throw new Error('No videos found on YouTube.');
                }
                const firstVideo = searchRes.videos[0];
                videoUrl = firstVideo.url;
                videoTitle = firstVideo.title;
                videoAuthor = firstVideo.author.name;
                videoThumbnail = firstVideo.thumbnail;
            }

            // 2. Dave Tech API Call
            const res = await axios.get(DAVE_YT_API, {
                params: { url: videoUrl, quality: quality },
                timeout: 25000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            const downloadUrl = findVideoUrl(res.data);
            if (!downloadUrl) {
                throw new Error('Video link not found in API response.');
            }

            // API se title/author update agar mila ho
            if (res.data?.title) videoTitle = res.data.title;
            if (res.data?.author) videoAuthor = res.data.author;

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 3. PREMIUM BOX CAPTION
            const caption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🎬 *${bold('YOUTUBE VIDEO')}*
┇◆┋
┇◆┋🎵 *Title:* ${videoTitle.substring(0, 35)}
┇◆┋👤 *Author:* ${videoAuthor}
┇◆┋📺 *Quality:* ${quality}p
┇◆┋🎧 *Audio:* ✅ Included
┇◆┋📥 *Status:* Downloaded
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © powered by ARSLAN MD 🖤`;

            // 🚀 4. BUFFER DOWNLOAD (Audio Fix)
            try {
                const videoRes = await axios.get(downloadUrl, { 
                    responseType: 'arraybuffer', 
                    timeout: 60000,
                    maxContentLength: 100 * 1024 * 1024, // 100MB
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const videoBuffer = Buffer.from(videoRes.data);

                await ctx.send({
                    video: videoBuffer,
                    mimetype: 'video/mp4',
                    caption: caption
                });
            } catch (bufferErr) {
                logger.warn(`[VIDEO] Buffer failed, trying URL method...`);
                await ctx.send({
                    video: { url: downloadUrl },
                    mimetype: 'video/mp4',
                    caption: caption
                });
            }

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[VIDEO] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}

            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Try a different video or quality.`
            );
        }
    }
};