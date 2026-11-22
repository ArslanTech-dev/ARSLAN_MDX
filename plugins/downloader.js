/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎵 PLAY.JS — ARSLAN MDX · YouTube MP3 Downloader (Keith API)    ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: play, song, music, ytmp3                              ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import yts from 'yt-search';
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
// 🎵 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const play = {
  name: 'play',
  aliases: ['song', 'music', 'ytmp3'],
  async run(ctx) {
    const searchQuery = ctx.args.join(' ').trim();

    if (!searchQuery) {
      return ctx.reply(`> 🎵 *${bold('USAGE')}*\n> ╰─➤ \`.play <song name>\`\n> ╰─➤ \`Ex: .play Kesariya\``);
    }

    let waitMsg;
    try {
      waitMsg = await ctx.reply(`> 🔍 *${bold('SEARCHING...')}*\n> ╰─➤ \`${searchQuery}\``);
      await ctx.react('⏳');
    } catch (e) {}

    try {
      // 1. Search on YouTube
      const { videos } = await yts(searchQuery);
      if (!videos || videos.length === 0) {
        throw new Error('No songs found for this query.');
      }

      const video = videos[0];
      const urlYt = video.url;
      const videoTitle = video.title;

      // Update wait message
      await ctx.sock.sendMessage(ctx.from, { 
        text: `> ⬇️ *${bold('DOWNLOADING...')}*\n> ╰─➤ \`${videoTitle}\``, 
        edit: waitMsg.key 
      }).catch(() => {});

      // 2. Fetch Audio from Keith API
      const response = await axios.get(`https://apis-keith.vercel.app/download/dlmp3?url=${urlYt}`, { timeout: 30000 });
      const data = response.data;

      if (!data || !data.status || !data.result || !data.result.downloadUrl) {
        throw new Error('Failed to fetch audio from the API.');
      }

      const audioUrl = data.result.downloadUrl;
      const title = data.result.title || videoTitle;

      // Delete wait message
      if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

      // 3. Prepare Caption
      const caption = 
        `> 🎧 *${bold('AUDIO DOWNLOADED')}*\n` +
        `> ────────────────\n` +
        `> 🎵 \`Title  : ${title}\`\n` +
        `> 📺 \`Source : YouTube\`\n` +
        `> ────────────────\n` +
        `> 💫 _POWERED BY ARSLAN MD_ 💫`;

      // 4. Send Audio (With Caption trick)
      const audioMsg = await ctx.send({
        audio: { url: audioUrl },
        mimetype: 'audio/mp4',
        fileName: `${title}.mp3`
      });

      // Reply to audio with caption
      await ctx.send({ text: caption }, { quoted: audioMsg });

      await ctx.react('✅');

    } catch (error) {
      logger.error(`[PLAY] Error: ${error.message}`);
      if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
      
      await ctx.react('❌');
      await ctx.reply(`> ❌ *${bold('DOWNLOAD FAILED')}*\n> ╰─➤ ${error.message}\n\n> © POWERED BY ARSLAN MD`);
    }
  }
};