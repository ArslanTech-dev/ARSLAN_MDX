/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎵 DOWNLOADER.JS — ARSLAN MDX · YouTube MP3 (Dave Tech API)     ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: play, song, music, ytmp3                              ║
 * ║  API: Dave Tech (/downloader/ytmp3 + ytplay + yta fallbacks)     ║
 * ║  Features: URL streaming first, 25MB buffer fallback only        ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import yts from 'yt-search';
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

const formatNumber = (num) => {
    if (!num) return 'N/A';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const formatDuration = (sec) => {
    const s = Number(sec) || 0;
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, '0')}`;
};

// ═══════════════════════════════════════════════════════════════════
// 🌐 DAVE TECH AUDIO FETCH (Multi-Endpoint Fallback)
// ═══════════════════════════════════════════════════════════════════
async function getDaveAudio(video, query) {
    const endpoints = [
        { name: 'ytmp3',   url: `${DAVE_API}/downloader/ytmp3`,   params: { url: video.url } },
        { name: 'ytplay',  url: `${DAVE_API}/downloader/ytplay`,  params: { q: query } },
        { name: 'yta',     url: `${DAVE_API}/downloader/yta`,     params: { url: video.url } },
        { name: 'ytastream', url: `${DAVE_API}/downloader/ytastream`, params: { url: video.url } },
    ];

    for (const ep of endpoints) {
        try {
            const res = await axios.get(ep.url, {
                params: ep.params,
                timeout: 25000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            const data = res.data;
            if (data?.status === true && data?.result?.download_url) {
                return { ...data.result, endpoint: ep.name };
            }
        } catch (e) {
            logger.warn(`[PLAY] ${ep.name} failed: ${e.message}`);
        }
    }
    throw new Error('All YouTube audio endpoints failed.');
}

function normalizeAudioUrl(url) {
    if (!url) return url;
    if (url.startsWith('/')) url = DAVE_API + url;
    // /download/audio/<id> ke sath format=mp3 zaroori hai
    if (url.includes('/download/audio/') && !url.includes('format=')) {
        url += (url.includes('?') ? '&' : '?') + 'format=mp3';
    }
    return url;
}

// ═══════════════════════════════════════════════════════════════════
// 🎵 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const play = {
    name: 'play',
    aliases: ['song', 'music', 'ytmp3'],
    async run(ctx) {
        const query = ctx.args.join(' ').trim();
        if (!query) {
            return ctx.reply(
                `> 🎵 *${bold('USAGE')}*\n> ╰─➤ \`.play <song name>\``
            );
        }

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('⏳');
        } catch {}

        try {
            // 1. YouTube Search (metadata + thumbnail)
            const searchRes = await yts(query);
            if (!searchRes.videos || searchRes.videos.length === 0) {
                throw new Error('No results found on YouTube.');
            }
            const video = searchRes.videos[0];

            // 2. Dave Tech se audio download_url lo
            const audioData = await getDaveAudio(video, query);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            const title = audioData.title || video.title || query;
            const author = video.author?.name || 'YouTube';
            const duration = video.timestamp || (audioData.duration ? formatDuration(audioData.duration) : 'Unknown');
            const views = video.views ? formatNumber(video.views) : 'N/A';
            const thumbnail = audioData.thumbnail || video.thumbnail;

            // 🎨 3. PREMIUM BOX CAPTION (Thumbnail ke sath)
            const downloadCaption =
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🎧 *${bold('AUDIO DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${title.substring(0, 35)}
┇◆┋⏱️ *Duration:* ${duration}
┇◆┋👀 *Views:* ${views}
┇◆┋📺 *Author:* ${author}
┇◆┋📥 *Status:* Downloading...
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇`;

            if (thumbnail) {
                await ctx.send({ image: { url: thumbnail }, caption: downloadCaption });
            } else {
                await ctx.reply(downloadCaption);
            }

            // 4. Audio URL ready karo
            const audioUrl = normalizeAudioUrl(audioData.download_url);
            const safeTitle = String(title).replace(/[^\w\s-]/g, '').trim().slice(0, 60) || 'audio';

            // 🚀 5. PEHLE URL STREAMING (Memory Safe)
            let sent = false;
            try {
                await ctx.send({
                    audio: { url: audioUrl },
                    mimetype: 'audio/mpeg',
                    fileName: `${safeTitle}.mp3`
                });
                sent = true;
            } catch (urlErr) {
                logger.warn(`[PLAY] URL audio failed: ${urlErr.message}. Trying buffer...`);
            }

            // 🚀 6. FALLBACK: Buffer download (sirf 25MB tak)
            if (!sent) {
                const audioRes = await axios.get(audioUrl, {
                    responseType: 'arraybuffer',
                    timeout: 60000,
                    maxContentLength: 25 * 1024 * 1024, // 25MB cap
                    headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                const buffer = Buffer.from(audioRes.data);
                if (!buffer.length) throw new Error('Empty audio buffer');

                await ctx.send({
                    audio: buffer,
                    mimetype: 'audio/mpeg',
                    fileName: `${safeTitle}.mp3`
                });
            }

            // 7. Short caption
            await ctx.reply(
                `> 🎵 *${title}*\n` +
                `> 👤 ${author}\n` +
                `> 🍎 *Source:* Dave Tech API (${audioData.endpoint})\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[PLAY] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(
                `> ❌ *${bold('FAILED')}*\n` +
                `> ╰─➤ ${err.message}\n` +
                `> ╰─➤ Try a different song.`
            );
        }
    }
};