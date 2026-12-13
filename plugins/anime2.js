/**
 * 🌸 ANIME2.JS — ARSLAN MDX · Anime Reaction GIFs
 */

import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import logger from '../utils/logger.js';

ffmpeg.setFfmpegPath(ffmpegPath.path);

// Convert GIF to MP4
const convertToMp4 = (gifBuffer) => {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const input = Readable.from(gifBuffer);
    const output = new PassThrough();

    output.on('data', (chunk) => chunks.push(chunk));
    output.on('end', () => resolve(Buffer.concat(chunks)));
    output.on('error', (err) => reject(err));

    ffmpeg(input)
      .inputFormat('gif')
      .outputFormat('mp4')
      .videoCodec('libx264')
      .outputOptions(['-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', 'faststart', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-an'])
      .on('error', (err) => reject(err))
      .pipe(output, { end: true });
  });
};

async function fetchReactionGif(type) {
    const apis = [
        async () => (await axios.get(`https://api.waifu.pics/sfw/${type}`, { timeout: 8000 })).data?.url,
        async () => (await axios.get(`https://nekos.best/api/v2/${type}`, { timeout: 8000 })).data?.results?.[0]?.url
    ];
    for (const api of apis) {
        try { const url = await api(); if (url) return url; } catch (e) {}
    }
    return null;
}

const createActionCommand = (name, apiType, emoji) => {
  return {
    name: name,
    aliases: [],
    async run(ctx) {
      try { await ctx.react(emoji); } catch {}
      try {
        const gifUrl = await fetchReactionGif(apiType);
        if (!gifUrl) throw new Error('All APIs failed.');
        
        const response = await axios.get(gifUrl, { responseType: 'arraybuffer', timeout: 15000 });
        const gifBuffer = Buffer.from(response.data);
        const mp4Buffer = await convertToMp4(gifBuffer);

        const caption = `> ${emoji} *${name.toUpperCase()}*\n\n> © POWERED BY ARSLAN MD`;

        await ctx.send({
          video: mp4Buffer,
          mimetype: 'video/mp4',
          gifPlayback: true,
          caption: caption
        });
        try { await ctx.react('✅'); } catch {}
      } catch (err) {
        logger.error(`[ANIME] ${name} failed: ${err.message}`);
        try { await ctx.react('❌'); } catch {}
        await ctx.reply(`> ❌ *Failed to fetch ${name} GIF.*`);
      }
    }
  };
};

export const kiss = createActionCommand('kiss', 'kiss', '💋');
export const hug = createActionCommand('hug', 'hug', '🤗');
export const slap = createActionCommand('slap', 'slap', '🖐️');
export const pat = createActionCommand('pat', 'pat', '🫳');
export const cuddle = createActionCommand('cuddle', 'cuddle', '🫂');
export const blush = createActionCommand('blush', 'blush', '😊');
export const smile = createActionCommand('smile', 'smile', '😁');
export const wave = createActionCommand('wave', 'wave', '👋');