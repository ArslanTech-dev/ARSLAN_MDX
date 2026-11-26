/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎵 DOWNLOADER.JS — ARSLAN MDX · XCASPER YouTube API (Free)      ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: play (song), video (ytmp4)                            ║
 * ║  API: ytv.xcasper.space (No Key, No Login)                      ║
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
        return res.data.results[0]; // Pehla result
    }
    throw new Error('No results found on YouTube.');
}

async function downloadMP3(videoId, bitrate = 320) {
    // Pehle try karo ke direct binary mile
    try {
        const res = await axios.get(`${XCASPER_BASE}/download/${videoId}`, {
            params: { format: 'mp3', bitrate: bitrate },
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: 50 * 1024 * 1024 // 50MB
        });
        const buffer = Buffer.from(res.data);
        if (buffer.length > 1000) {
            return { buffer, mimetype: 'audio/mpeg' };
        }
    } catch (e) {
        // Agar direct binary fail ho, toh JSON try karo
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

async function downloadMP4(videoId, quality = 720) {
    try {
        const res = await axios.get(`${XCASPER_BASE}/download/${videoId}`, {
            params: { format: 'mp4', quality: quality },
            responseType: 'arraybuffer',
            timeout: 60000,
            maxContentLength: 100 * 1024 * 1024 // 100MB
        });
        const buffer = Buffer.from(res.data);
        if (buffer.length > 1000) {
            return { buffer, mimetype: 'video/mp4' };
        }
    } catch (e) {
        const res = await axios.get(`${XCASPER_BASE}/download/${videoId}`, {
            params: { format: 'mp4', quality: quality },
            timeout: 60000
        });
        if (res.data?.url) {
            return { url: res.data.url, mimetype: 'video/mp4' };
        }
    }
    throw new Error('MP4 download failed.');
}

// ═══════════════════════════════════════════════════════════════════
// 🎵 1. PLAY (.play / .song) — MP3 Download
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

            // Update wait message
            await ctx.sock.sendMessage(ctx.from, {
                text: `> ⬇️ *${bold('DOWNLOADING MP3...')}*\n> ╰─➤ \`${title}\``,
                edit: waitMsg.key
            }).catch(() => {});

            const audio = await downloadMP3(videoId, 320);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // Thumbnail bhejo
            if (thumbnail) {
                await ctx.send({
                    image: { url: thumbnail },
                    caption: `> 🎵 *${bold('AUDIO DOWNLOADED')}*\n> ────────────────\n> 🎤 \`Title  : ${title}\`\n> 👤 \`Artist : ${author}\`\n> ────────────────\n> ⏳ _Sending Audio..._`
                });
            }

            // Audio bhejo
            const audioMsg = await ctx.send({
                audio: audio.buffer || { url: audio.url },
                mimetype: 'audio/mpeg',
                fileName: `${title}.mp3`
            });

            // Caption reply
            await ctx.send({
                text: `> 🎧 *${bold('AUDIO DOWNLOADED')}*\n> ────────────────\n> 🎵 \`Title  : ${title}\`\n> 👤 \`Artist : ${author}\`\n> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`
            }, { quoted: audioMsg });

            await ctx.react('✅');
        } catch (err) {
            logger.error(`[PLAY] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            await ctx.react('❌');
            await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ ${err.message}\n> ╰─➤ Try a different song.`);
        }
    }
};

// ═══════════════════════════════════════════════════════════════════
// 🎬 2. VIDEO (.video / .ytmp4) — MP4 Download
// ═══════════════════════════════════════════════════════════════════
export const video = {
    name: 'video',
    aliases: ['ytmp4', 'mp4'],
    async run(ctx) {
        const query = ctx.args.join(' ').trim();
        if (!query) return ctx.reply(`> 🎬 *${bold('USAGE')}*\n> ╰─➤ \`.video <video name or URL>\``);

        let waitMsg;
        try {
            waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING VIDEO...')}*\n> ╰─➤ \`${query}\``);
            await ctx.react('⏳');
        } catch (e) {}

        try {
            let videoId;
            let title = query;
            let author = 'YouTube';
            let thumbnail = null;

            // Agar URL hai toh ID nikaalo
            if (query.includes('youtube.com') || query.includes('youtu.be')) {
                const match = query.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                if (!match) throw new Error('Invalid YouTube URL.');
                videoId = match[1];
            } else {
                const video = await searchYouTube(query);
                videoId = video.id;
                title = video.title;
                author = video.channel;
                thumbnail = video.thumbnail;
            }

            await ctx.sock.sendMessage(ctx.from, {
                text: `> ⬇️ *${bold('DOWNLOADING MP4 (720p)...')}*\n> ╰─➤ \`${title}\``,
                edit: waitMsg.key
            }).catch(() => {});

            const videoData = await downloadMP4(videoId, 720);

            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            if (thumbnail) {
                await ctx.send({
                    image: { url: thumbnail },
                    caption: `> 🎬 *${bold('VIDEO FOUND')}*\n> ────────────────\n> 📝 \`Title : ${title}\`\n> 👤 \`Channel : ${author}\`\n> ────────────────\n> ⏳ _Sending Video..._`
                });
            }

            await ctx.send({
                video: videoData.buffer || { url: videoData.url },
                mimetype: 'video/mp4',
                fileName: `${title.replace(/[^\w\s-]/g, '')}.mp4`,
                caption: `> 🎬 *${bold('VIDEO DOWNLOADED')}*\n> ────────────────\n> 📝 \`Title : ${title}\`\n> 👤 \`Channel : ${author}\`\n> ────────────────\n> 💫 _POWERED BY ARSLAN MD_ 💫`
            });

            await ctx.react('✅');
        } catch (err) {
            logger.error(`[VIDEO] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            await ctx.react('❌');
            await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ ${err.message}\n> ╰─➤ Try a different video.`);
        }
    }
};