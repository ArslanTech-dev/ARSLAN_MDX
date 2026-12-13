/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎵 DOWNLOADER.JS — ARSLAN MDX · YouTube MP3 Downloader          ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: play, song, music, ytmp3                              ║
 * ║  API: XCASPER API (Free, No Key, IP Block Safe)                  ║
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

// Number formatting (e.g., 191017451 -> 191,017,451)
const formatNumber = (num) => {
    if (!num) return 'N/A';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

// ═══════════════════════════════════════════════════════════════════
// 🌐 XCASPER API ENDPOINTS
// ═══════════════════════════════════════════════════════════════════
const XCASPER_BASE = 'https://ytv.xcasper.space/api';

async function searchYouTube(query) {
    const res = await axios.get(`${XCASPER_BASE}/search`, {
        params: { q: query },
        timeout: 15000
    });
    if (res.data?.success && res.data?.results?.length > 0) {
        return res.data.results[0];
    }
    throw new Error('No results found on YouTube.');
}

async function downloadMP3(videoId, bitrate = 320) {
    try {
        const res = await axios.get(`${XCASPER_BASE}/download/${videoId}`, {
            params: { format: 'mp3', bitrate: bitrate },
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: 50 * 1024 * 1024 // 50MB Limit
        });
        const buffer = Buffer.from(res.data);
        if (buffer.length > 1000) {
            return { buffer, mimetype: 'audio/mpeg' };
        }
    } catch (e) {
        // Fallback to URL if buffer fails
        const res = await axios.get(`${XCASPER_BASE}/download/${videoId}`, {
            params: { format: 'mp3', bitrate: bitrate },
            timeout: 60000
        });
        if (res.data?.url) {
            return { url: res.data.url, mimetype: 'audio/mpeg' };
        }
    }
    throw new Error('MP3 download failed.');
}

// ═══════════════════════════════════════════════════════════════════
// 🎵 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const play = {
    name: 'play',
    aliases: ['song', 'music', 'ytmp3'],
    async run(ctx) {
        const query = ctx.args.join(' ').trim();
        if (!query) return ctx.reply(`> 🎵 *${bold('USAGE')}*\n> ╰─➤ \`.play <song name>\``);

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            const video = await searchYouTube(query);
            const videoId = video.id;
            const title = video.title || query;
            const author = video.channel || 'YouTube';
            const thumbnail = video.thumbnail;
            
            // API se duration aur views nikaalo
            const duration = video.duration || video.timestamp || 'Unknown';
            const views = video.views ? formatNumber(video.views) : 'N/A';

            // Wait message delete karo
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 🎨 1. PREMIUM BOX DESIGN (Thumbnail ke sath)
            const downloadCaption = 
`*╭─❍══ ⃟ ⃟ ⃟   𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇   ⃟ ⃟ ⃟══⊷❍*
┇◆╭┉┉┉┉┉┉┉┉┉┉━┈⊷
┇◆┋🎧 *${bold('AUDIO DOWNLOADER')}*
┇◆┋
┇◆┋🎵 *Title:* ${title.substring(0, 35)}...
┇◆┋⏱️ *Duration:* ${duration}
┇◆┋👀 *Views:* ${views}
┇◆┋📺 *Author:* ${author}
┇◆┋📥 *Status:* Downloading...
┇◆╰┉┉┉┉┉┉┉┉┉┉┉┉┉━┈⊷
╰═══════════════════⍟

> © ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𝙰𝚁𝚂𝙻𝙰𝙽 𝙼𝙳𝚇`;

            if (thumbnail) {
                await ctx.send({
                    image: { url: thumbnail },
                    caption: downloadCaption
                });
            } else {
                await ctx.reply(downloadCaption);
            }

            // 2. Audio Download karo
            const audio = await downloadMP3(videoId, 320);

            // 🎧 3. Audio bhejo (Simple & Short Caption)
            await ctx.send({
                audio: audio.buffer || { url: audio.url },
                mimetype: 'audio/mpeg',
                fileName: `${title.replace(/[^\w\s-]/g, '')}.mp3`,
                caption: `> 🎵 *${title}*\n> 👤 ${author}\n\n> 💫 _POWERED BY ARSLAN MD_ 💫`
            });

            try { await ctx.react('✅'); } catch {}
        } catch (err) {
            logger.error(`[PLAY] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ ${err.message}\n> ╰─➤ Try a different song.`);
        }
    }
};