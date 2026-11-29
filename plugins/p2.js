/**
 * 🔞 NSFW.JS — ARSLAN MDX · 15 NSFW Image Commands
 * APIs: waifu.pics + nekobot.xyz
 * npm install axios
 */

import axios from 'axios';
import logger from '../utils/logger.js';

const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
  const last = cooldowns.get(jid) ?? 0;
  if (Date.now() - last < COOLDOWN_MS) return true;
  cooldowns.set(jid, Date.now());
  return false;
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
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 15_000 });
  return Buffer.from(res.data);
}

function makeCaption(cmd, label) {
  return [
    `╔══════════════════════╗`,
    `║   🔞 ARSLAN MDX NSFW  ║`,
    `╚══════════════════════╝`,
    ``,
    `> 🏷️ *Command:* _.${cmd}_`,
    `> 🎯 *Category:* ${label}`,
    `> ────────────────`,
    `> 💫 _POWERED BY ARSLAN MD_ 💫`,
  ].join('\n');
}

async function handleNsfw(ctx, cmd, waifuEp, nekobotType, label) {
  if (isOnCooldown(ctx.sender)) return ctx.reply('> ⏳ _3 seconds wait karo._');
  await ctx.react('🔞');
  let url = null;
  if (waifuEp) {
    try { url = await fromWaifuPics(waifuEp); logger.info(`[nsfw:${cmd}] waifu OK`); }
    catch (e) { logger.error(`[nsfw:${cmd}] waifu FAIL: ${e.message}`); }
  }
  if (!url && nekobotType) {
    try { url = await fromNekobot(nekobotType); logger.info(`[nsfw:${cmd}] nekobot OK`); }
    catch (e) { logger.error(`[nsfw:${cmd}] nekobot FAIL: ${e.message}`); }
  }
  if (!url) return ctx.reply(`> ❌ _API down hai. Baad mein try karo._`);
  try {
    const buf = await downloadBuffer(url);
    await ctx.send({ image: buf, caption: makeCaption(cmd, label), mimetype: 'image/jpeg' });
  } catch (e) {
    logger.error(`[nsfw:${cmd}] send FAIL: ${e.message}`);
    await ctx.reply(`> ❌ _Error: ${e.message}_`);
  }
}

export const boobs   = { name: 'boobs',    async run(ctx) { await handleNsfw(ctx, 'boobs',    'waifu',   'boobs',   '🍒 Boobs');     }};
export const tits    = { name: 'tits',     async run(ctx) { await handleNsfw(ctx, 'tits',     'waifu',   'boobs',   '🍒 Tits');      }};
export const ass     = { name: 'ass',      async run(ctx) { await handleNsfw(ctx, 'ass',      'waifu',   'ass',     '🍑 Ass');       }};
export const pussy   = { name: 'pussy',    async run(ctx) { await handleNsfw(ctx, 'pussy',    'waifu',   'pussy',   '🌸 Pussy');     }};
export const fuck    = { name: 'fuck',     async run(ctx) { await handleNsfw(ctx, 'fuck',     'waifu',   'hentai',  '🔥 Fuck');      }};
export const blowjob = { name: 'blowjob',  aliases: ['bj'], async run(ctx) { await handleNsfw(ctx, 'blowjob', 'blowjob', 'blowjob', '💋 Blowjob'); }};
export const hentai  = { name: 'hentai',   async run(ctx) { await handleNsfw(ctx, 'hentai',   'waifu',   'hentai',  '🎌 Hentai');    }};
export const neko    = { name: 'neko',     async run(ctx) { await handleNsfw(ctx, 'neko',     'neko',    'hneko',   '🐱 Neko');      }};
export const cum     = { name: 'cum',      async run(ctx) { await handleNsfw(ctx, 'cum',      'waifu',   'cum',     '💦 Cum');       }};
export const paizuri = { name: 'paizuri',  async run(ctx) { await handleNsfw(ctx, 'paizuri',  'waifu',   'hentai',  '🫲 Paizuri');   }};
export const thigh   = { name: 'thigh',    async run(ctx) { await handleNsfw(ctx, 'thigh',    'waifu',   'hthigh',  '🦵 Thigh');     }};
export const gonewild= { name: 'gonewild', async run(ctx) { await handleNsfw(ctx, 'gonewild', 'waifu',   'pgif',    '🌊 Gone Wild'); }};
export const feet    = { name: 'feet',     async run(ctx) { await handleNsfw(ctx, 'feet',     'waifu',   'hfeet',   '🦶 Feet');      }};
export const trap    = { name: 'trap',     async run(ctx) { await handleNsfw(ctx, 'trap',     'waifu',   'trap',    '🌀 Trap');      }};
export const ero     = { name: 'ero',      async run(ctx) { await handleNsfw(ctx, 'ero',      'waifu',   'hentai',  '🌸 Ero');       }};