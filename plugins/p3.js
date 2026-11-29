/**
 * 🎬 NSFWGIF.JS — ARSLAN MDX · 15 NSFW Animated GIF Commands
 * APIs: waifu.pics + nekobot.xyz
 * npm install axios fluent-ffmpeg @ffmpeg-installer/ffmpeg
 */

import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import logger from '../utils/logger.js';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
  const last = cooldowns.get(jid) ?? 0;
  if (Date.now() - last < COOLDOWN_MS) return true;
  cooldowns.set(jid, Date.now());
  return false;
}

function reencodeToMp4(inputBuf, inputFmt) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const input  = Readable.from(inputBuf);
    const output = new PassThrough();
    output.on('data',  c  => chunks.push(c));
    output.on('end',   () => resolve(Buffer.concat(chunks)));
    output.on('error', reject);
    ffmpeg(input)
      .inputFormat(inputFmt)
      .outputFormat('mp4')
      .videoCodec('libx264')
      .outputOptions(['-preset','veryfast','-pix_fmt','yuv420p','-movflags','faststart','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-an'])
      .on('error', reject)
      .pipe(output, { end: true });
  });
}

async function fromWaifuPics(endpoint) {
  const res = await axios.get(`https://api.waifu.pics/nsfw/${endpoint}`, { timeout: 8_000 });
  const url = res.data?.url;
  if (!url) throw new Error(`waifu.pics no url: ${endpoint}`);
  return url;
}

async function fromNekobot(type) {
  const res = await axios.get(`https://nekobot.xyz/api/image?type=${type}`, { timeout: 8_000 });
  const url = res.data?.message;
  if (!url) throw new Error(`nekobot no url: ${type}`);
  return url;
}

async function downloadBuffer(url) {
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 20_000 });
  return Buffer.from(res.data);
}

function makeCaption(cmd, label) {
  return [
    `╔══════════════════════╗`,
    `║  🎬 ARSLAN MDX NSFW   ║`,
    `╚══════════════════════╝`,
    ``,
    `> 🎬 *Command:* _.${cmd}_`,
    `> 🔁 *Type:* ${label} _(Animated)_`,
    `> ────────────────`,
    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
  ].join('\n');
}

async function handleNsfwGif(ctx, cmd, waifuEp, nekobotType, label) {
  if (isOnCooldown(ctx.sender)) return ctx.reply('> ⏳ _3 seconds wait karo._');
  await ctx.react('🎬');
  let url = null;
  if (waifuEp) {
    try { url = await fromWaifuPics(waifuEp); logger.info(`[nsfwgif:${cmd}] waifu OK`); }
    catch (e) { logger.error(`[nsfwgif:${cmd}] waifu FAIL: ${e.message}`); }
  }
  if (!url && nekobotType) {
    try { url = await fromNekobot(nekobotType); logger.info(`[nsfwgif:${cmd}] nekobot OK`); }
    catch (e) { logger.error(`[nsfwgif:${cmd}] nekobot FAIL: ${e.message}`); }
  }
  if (!url) return ctx.reply(`> ❌ _API down hai. Baad mein try karo._`);
  let buf;
  try { buf = await downloadBuffer(url); }
  catch (e) { return ctx.reply(`> ❌ _Download fail: ${e.message}_`); }
  const inputFmt = url.toLowerCase().split('?')[0].endsWith('.mp4') ? 'mp4' : 'gif';
  let mp4Buf;
  try { mp4Buf = await reencodeToMp4(buf, inputFmt); }
  catch (e) { return ctx.reply(`> ❌ _Encode fail: ${e.message}_`); }
  try {
    await ctx.send({ video: mp4Buf, mimetype: 'video/mp4', gifPlayback: true, caption: makeCaption(cmd, label) });
  } catch (e) {
    await ctx.reply(`> ❌ _Send fail: ${e.message}_`);
  }
}

export const gifboobs  = { name: 'gifboobs',  async run(ctx) { await handleNsfwGif(ctx, 'gifboobs',  'waifu',   'boobs',   '🍒 Boobs GIF');    }};
export const gifass    = { name: 'gifass',    async run(ctx) { await handleNsfwGif(ctx, 'gifass',    'waifu',   'ass',     '🍑 Ass GIF');      }};
export const gifpussy  = { name: 'gifpussy',  async run(ctx) { await handleNsfwGif(ctx, 'gifpussy',  'waifu',   'pussy',   '🌸 Pussy GIF');    }};
export const giffuck   = { name: 'giffuck',   async run(ctx) { await handleNsfwGif(ctx, 'giffuck',   'waifu',   'hentai',  '🔥 Fuck GIF');     }};
export const gifbj     = { name: 'gifbj',     aliases: ['gifblowjob'], async run(ctx) { await handleNsfwGif(ctx, 'gifbj',  'blowjob', 'blowjob', '💋 Blowjob GIF'); }};
export const gifcum    = { name: 'gifcum',    async run(ctx) { await handleNsfwGif(ctx, 'gifcum',    'cum',     'cum',     '💦 Cum GIF');      }};
export const gifhentai = { name: 'gifhentai', async run(ctx) { await handleNsfwGif(ctx, 'gifhentai', 'waifu',   'hentai',  '🎌 Hentai GIF');   }};
export const gifneko   = { name: 'gifneko',   async run(ctx) { await handleNsfwGif(ctx, 'gifneko',   'neko',    'hentai',  '🐱 Neko GIF');     }};
export const giftrap   = { name: 'giftrap',   async run(ctx) { await handleNsfwGif(ctx, 'giftrap',   'trap',    'hentai',  '🌀 Trap GIF');     }};
export const gifthigh  = { name: 'gifthigh',  async run(ctx) { await handleNsfwGif(ctx, 'gifthigh',  'waifu',   'hentai',  '🦵 Thigh GIF');    }};
export const gifpaizuri= { name: 'gifpaizuri',async run(ctx) { await handleNsfwGif(ctx, 'gifpaizuri','waifu',   'hentai',  '🫲 Paizuri GIF');  }};
export const giflick   = { name: 'giflick',   async run(ctx) { await handleNsfwGif(ctx, 'giflick',   'les',     'hentai',  '👅 Lick GIF');     }};
export const gifanal   = { name: 'gifanal',   async run(ctx) { await handleNsfwGif(ctx, 'gifanal',   'anal',    'hentai',  '🍑 Anal GIF');     }};
export const gifspank  = { name: 'gifspank',  async run(ctx) { await handleNsfwGif(ctx, 'gifspank',  'femdom',  'hentai',  '👋 Spank GIF');    }};
export const gifero    = { name: 'gifero',    async run(ctx) { await handleNsfwGif(ctx, 'gifero',    'waifu',   'hentai',  '🌸 Ero GIF');      }};