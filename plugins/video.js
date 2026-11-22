/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎬 VIDEO.JS — ARSLAN MDX · YouTube Video Downloader (3 APIs)    ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: video (ytmp4, mp4)                                    ║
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

const AXIOS_DEFAULTS = {
    timeout: 30000, // 30s timeout taake bot hang na ho
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*'
    }
};

async function tryRequest(getter, attempts = 2) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await getter();
        } catch (err) {
            lastError = err;
            if (attempt < attempts) await new Promise(r => setTimeout(r, 1000));
        }
    }
    throw lastError;
}

// ═══════════════════════════════════════════════════════════════════
// 🌐 MULTI-API FETCHERS
// ═══════════════════════════════════════════════════════════════════
async function getEliteProTechVideo(youtubeUrl) {
    const apiUrl = `https://eliteprotech-apis.zone.id/ytdown?url=${encodeURIComponent(youtubeUrl)}&format=mp4`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.success && res?.data?.downloadURL) {
        return { download: res.data.downloadURL, title: res.data.title };
    }
    throw new Error('EliteProTech failed');
}

async function getYupraVideo(youtubeUrl) {
    const apiUrl = `https://api.yupra.my.id/api/downloader/ytmp4?url=${encodeURIComponent(youtubeUrl)}`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.success && res?.data?.data?.download_url) {
        return { download: res.data.data.download_url, title: res.data.data.title };
    }
    throw new Error('Yupra failed');
}

async function getOkatsuVideo(youtubeUrl) {
    const apiUrl = `https://okatsu-rolezapiiz.vercel.app/downloader/ytmp4?url=${encodeURIComponent(youtubeUrl)}`;
    const res = await tryRequest(() => axios.get(apiUrl, AXIOS_DEFAULTS));
    if (res?.data?.result?.mp4) {
        return { download: res.data.result.mp4, title: res.data.result.title };
    }
    throw new Error('Okatsu failed');
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const video = {
    name: 'video',
    aliases: ['ytmp4', 'mp4'],
    async run(ctx) {
        let searchQuery = ctx.args.join(' ').trim();
        
        if (!searchQuery) {
            return ctx.reply(`> 🎬 *${bold('USAGE')}*\n> ╰─➤ \`.video <search_query_or_url>\`\n> ╰─➤ \`Ex: .video Dhurandhar Trailer\``);
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING VIDEO...')}*\n> ╰─➤ \`${searchQuery}\``);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            let videoUrl = '';
            let videoTitle = '';
            let videoThumbnail = '';

            // 1. URL check ya Search
            if (searchQuery.startsWith('http://') || searchQuery.startsWith('https://')) {
                videoUrl = searchQuery;
            } else {
                const { videos } = await yts(searchQuery);
                if (!videos || videos.length === 0) throw new Error('No videos found!');
                videoUrl = videos[0].url;
                videoTitle = videos[0].title;
                videoThumbnail = videos[0].thumbnail;
            }

            // 2. Thumbnail bhejo (agar mila ho)
            try {
                const ytId = (videoUrl.match(/(?:youtu\.be\/|v=)([a-zA-Z0-9_-]{11})/) || [])[1];
                const thumb = videoThumbnail || (ytId ? `https://i.ytimg.com/vi/${ytId}/sddefault.jpg` : undefined);
                const captionTitle = videoTitle || searchQuery;
                
                if (thumb) {
                    if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
                    await ctx.send({
                        image: { url: thumb },
                        caption: `> 🎬 *${bold('VIDEO FOUND')}*\n> ────────────────\n> 📝 \`Title : ${captionTitle.substring(0, 30)}...\`\n> ⏳ _Downloading... Please wait._`
                    });
                }
            } catch (e) { logger.warn('[VIDEO] Thumbnail error'); }

            // 3. APIs Fallback List
            const apiMethods = [
                { name: 'EliteProTech', method: () => getEliteProTechVideo(videoUrl) },
                { name: 'Yupra', method: () => getYupraVideo(videoUrl) },
                { name: 'Okatsu', method: () => getOkatsuVideo(videoUrl) }
            ];

            let videoData = null;
            for (const api of apiMethods) {
                try {
                    logger.info(`[VIDEO] Trying ${api.name}...`);
                    videoData = await api.method();
                    if (videoData?.download) break; // Success
                } catch (err) {
                    logger.warn(`[VIDEO] ${api.name} failed: ${err.message}`);
                }
            }

            if (!videoData || !videoData.download) {
                throw new Error('All download sources failed. Content may be restricted.');
            }

            // 4. Video Send karo
            const finalTitle = videoData.title || videoTitle || 'Video';
            const cleanFileName = finalTitle.replace(/[^\w\s-]/g, '').trim() + '.mp4';

            const caption = 
                `> 🎬 *${bold('VIDEO DOWNLOADED')}*\n` +
                `> ────────────────\n` +
                `> 📝 \`Title : ${finalTitle}\`\n` +
                `> ────────────────\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.send({
                video: { url: videoData.download },
                mimetype: 'video/mp4',
                fileName: cleanFileName,
                caption: caption
            });

            try { await ctx.react('✅'); } catch {}

        } catch (error) {
            logger.error(`[VIDEO] Error: ${error.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            
            let errorMessage = '❌ Failed to download video.';
            if (error.message.includes('All download sources failed')) {
                errorMessage = '❌ All download sources failed. The video might be blocked or too long.';
            }
            
            await ctx.reply(`> ${errorMessage}\n> ╰─➤ Try a different video.`);
        }
    }
};