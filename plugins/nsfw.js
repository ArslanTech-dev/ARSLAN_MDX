// plugins/nsfw.js
// 🔞 ARSLAN MDX — NSFW Plugin (Images + GIFs combined)
// deps: npm install axios fluent-ffmpeg
// API: nekobot.xyz (confirmed working)
// Drop into plugins/ — no other file changes needed

import axios from 'axios';
import { Readable, PassThrough } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import logger from '../utils/logger.js';

// ── Cooldown ──────────────────────────────────────────────
const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
  const last = cooldowns.get(jid) ?? 0;
  if (Date.now() - last < COOLDOWN_MS) return true;
  cooldowns.set(jid, Date.now());
  return false;
}

// ── nekobot fetch ─────────────────────────────────────────
// Confirmed working types: hentai, pgif, cum, blowjob, anal, ass, thigh
async function fromNekobot(type) {
  const res = await axios.get(
    `https://nekobot.xyz/api/image?type=${type}`,
    { timeout: 12_000 }
  );
  const url = res.data?.message;
  if (!url) throw new Error(`nekobot no url for type: ${type}`);
  return url;
}

async function downloadBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 20_000,
  });
  return Buffer.from(res.data);
}

// ── ffmpeg: GIF/MP4 → MP4 (gifPlayback) ──────────────────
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
      .outputOptions([
        '-preset', 'veryfast',
        '-pix_fmt', 'yuv420p',
        '-movflags', 'faststart',
        '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-an',
      ])
      .on('error', reject)
      .pipe(output, { end: true });
  });
}

// ── Helpers ───────────────────────────────────────────────
function isGifUrl(url) {
  const clean = url.toLowerCase().split('?')[0];
  return clean.endsWith('.gif') || clean.endsWith('.mp4');
}

function getInputFmt(url) {
  return url.toLowerCase().split('?')[0].endsWith('.mp4') ? 'mp4' : 'gif';
}

// ── Send image ────────────────────────────────────────────
async function sendImage(ctx, cmd, nekobotType, label) {
  if (isOnCooldown(ctx.sender)) return ctx.reply('⏳ 3 second wait karo.');
  await ctx.react('🔞');

  let url;
  try {
    url = await fromNekobot(nekobotType);
    logger.info(`[nsfw:${cmd}] url → ${url}`);
  } catch (e) {
    logger.error(`[nsfw:${cmd}] fetch fail: ${e.message}`);
    return ctx.reply('❌ API down hai, baad mein try karo.');
  }

  try {
    const buf = await downloadBuffer(url);
    await ctx.send({
      image: buf,
      caption: `🔞 *${label}*\n> 💫 _POWERED BY ARSLAN MD_ 💫`,
      mimetype: 'image/jpeg',
    });
  } catch (e) {
    logger.error(`[nsfw:${cmd}] send fail: ${e.message}`);
    await ctx.reply(`❌ Error: ${e.message}`);
  }
}

// ── Send GIF (animated loop) ──────────────────────────────
async function sendGif(ctx, cmd, nekobotType, label) {
  if (isOnCooldown(ctx.sender)) return ctx.reply('⏳ 3 second wait karo.');
  await ctx.react('🎬');

  let url;
  try {
    url = await fromNekobot(nekobotType);
    logger.info(`[nsfwgif:${cmd}] url → ${url}`);
  } catch (e) {
    logger.error(`[nsfwgif:${cmd}] fetch fail: ${e.message}`);
    return ctx.reply('❌ API down hai, baad mein try karo.');
  }

  let buf;
  try {
    buf = await downloadBuffer(url);
  } catch (e) {
    logger.error(`[nsfwgif:${cmd}] download fail: ${e.message}`);
    return ctx.reply(`❌ Download fail: ${e.message}`);
  }

  let mp4Buf;
  try {
    const fmt = getInputFmt(url);
    mp4Buf = await reencodeToMp4(buf, fmt);
    logger.info(`[nsfwgif:${cmd}] encode ok ${mp4Buf.length} bytes`);
  } catch (e) {
    logger.error(`[nsfwgif:${cmd}] ffmpeg fail: ${e.message}`);
    return ctx.reply(`❌ Encode fail: ${e.message}`);
  }

  try {
    await ctx.send({
      video:       mp4Buf,
      mimetype:    'video/mp4',
      gifPlayback: true,
      caption:     `🎬 *${label}*\n> 💫 _POWERED BY ARSLAN MD_ 💫`,
    });
  } catch (e) {
    logger.error(`[nsfwgif:${cmd}] send fail: ${e.message}`);
    await ctx.reply(`❌ Send fail: ${e.message}`);
  }
}

// ════════════════════════════════════════════════════════
//  IMAGE COMMANDS (15)
// ════════════════════════════════════════════════════════
export const hentai   = { name: 'hentai',   async run(ctx) { await sendImage(ctx, 'hentai',   'hentai',   '🎌 Hentai');   }};
export const fuck     = { name: 'fuck',      async run(ctx) { await sendImage(ctx, 'fuck',     'hentai',   '🔥 Fuck');     }};
export const boobs    = { name: 'boobs',     async run(ctx) { await sendImage(ctx, 'boobs',    'hentai',   '🍒 Boobs');    }};
export const tits     = { name: 'tits',      async run(ctx) { await sendImage(ctx, 'tits',     'pgif',     '🍒 Tits');     }};
export const ass      = { name: 'ass',       async run(ctx) { await sendImage(ctx, 'ass',      'ass',      '🍑 Ass');      }};
export const pussy    = { name: 'pussy',     async run(ctx) { await sendImage(ctx, 'pussy',    'hentai',   '🌸 Pussy');    }};
export const blowjob  = { name: 'blowjob',   aliases: ['bj'], async run(ctx) { await sendImage(ctx, 'blowjob', 'blowjob', '💋 Blowjob'); }};
export const cum      = { name: 'cum',       async run(ctx) { await sendImage(ctx, 'cum',      'cum',      '💦 Cum');      }};
export const anal     = { name: 'anal',      async run(ctx) { await sendImage(ctx, 'anal',     'anal',     '🍑 Anal');     }};
export const thigh    = { name: 'thigh',     async run(ctx) { await sendImage(ctx, 'thigh',    'thigh',    '🦵 Thigh');    }};
export const neko     = { name: 'neko',      async run(ctx) { await sendImage(ctx, 'neko',     'hentai',   '🐱 Neko');     }};
export const trap     = { name: 'trap',      async run(ctx) { await sendImage(ctx, 'trap',     'hentai',   '🌀 Trap');     }};
export const paizuri  = { name: 'paizuri',   async run(ctx) { await sendImage(ctx, 'paizuri',  'hentai',   '🫲 Paizuri');  }};
export const feet     = { name: 'feet',      async run(ctx) { await sendImage(ctx, 'feet',     'hentai',   '🦶 Feet');     }};
export const ero      = { name: 'ero',       async run(ctx) { await sendImage(ctx, 'ero',      'pgif',     '🌸 Ero');      }};

// ════════════════════════════════════════════════════════
//  GIF COMMANDS (15) — animated loop in WhatsApp
// ════════════════════════════════════════════════════════
export const gifhentai  = { name: 'gifhentai',  async run(ctx) { await sendGif(ctx, 'gifhentai',  'hentai',  '🎌 Hentai GIF');  }};
export const giffuck    = { name: 'giffuck',    async run(ctx) { await sendGif(ctx, 'giffuck',    'hentai',  '🔥 Fuck GIF');    }};
export const gifboobs   = { name: 'gifboobs',   async run(ctx) { await sendGif(ctx, 'gifboobs',   'pgif',    '🍒 Boobs GIF');   }};
export const gifass     = { name: 'gifass',     async run(ctx) { await sendGif(ctx, 'gifass',     'ass',     '🍑 Ass GIF');     }};
export const gifpussy   = { name: 'gifpussy',   async run(ctx) { await sendGif(ctx, 'gifpussy',   'hentai',  '🌸 Pussy GIF');   }};
export const gifbj      = { name: 'gifbj',      aliases: ['gifblowjob'], async run(ctx) { await sendGif(ctx, 'gifbj', 'blowjob', '💋 Blowjob GIF'); }};
export const gifcum     = { name: 'gifcum',     async run(ctx) { await sendGif(ctx, 'gifcum',     'cum',     '💦 Cum GIF');     }};
export const gifanal    = { name: 'gifanal',    async run(ctx) { await sendGif(ctx, 'gifanal',    'anal',    '🍑 Anal GIF');    }};
export const gifthigh   = { name: 'gifthigh',   async run(ctx) { await sendGif(ctx, 'gifthigh',   'thigh',   '🦵 Thigh GIF');   }};
export const gifneko    = { name: 'gifneko',    async run(ctx) { await sendGif(ctx, 'gifneko',    'hentai',  '🐱 Neko GIF');    }};
export const giftrap    = { name: 'giftrap',    async run(ctx) { await sendGif(ctx, 'giftrap',    'hentai',  '🌀 Trap GIF');    }};
export const gifpaizuri = { name: 'gifpaizuri', async run(ctx) { await sendGif(ctx, 'gifpaizuri', 'hentai',  '🫲 Paizuri GIF'); }};
export const giflick    = { name: 'giflick',    async run(ctx) { await sendGif(ctx, 'giflick',    'hentai',  '👅 Lick GIF');    }};
export const gifspank   = { name: 'gifspank',   async run(ctx) { await sendGif(ctx, 'gifspank',   'hentai',  '👋 Spank GIF');   }};
export const gifero     = { name: 'gifero',     async run(ctx) { await sendGif(ctx, 'gifero',     'pgif',    '🌸 Ero GIF');     }};
