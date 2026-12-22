/**
 * 🌸 ANIME2.JS — ARSLAN MDX · Anime Reaction GIFs
 */

import { getAnimeVideoBuffer } from '../lib/animeReaction.js';
import logger from '../utils/logger.js';

const CAPTION = '> *POWERED by ARSLAN MD* 🖤';

const createActionCommand = (name, apiType, emoji) => ({
  name,
  aliases: [],
  async run(ctx) {
    try { await ctx.react(emoji); } catch {}

    try {
      const mp4Buffer = await getAnimeVideoBuffer(apiType);

      if (!mp4Buffer || mp4Buffer.length < 100) {
        throw new Error('Empty video buffer');
      }

      await ctx.send({
        video: mp4Buffer,
        mimetype: 'video/mp4',
        gifPlayback: true,
        caption: CAPTION
      });

      try { await ctx.react('✅'); } catch {}
    } catch (err) {
      logger.error(`[${name.toUpperCase()}] ${err.message}`);
      try { await ctx.react('❌'); } catch {}
      await ctx.reply(`> ${emoji} *${name.toUpperCase()}*\n> ❌ ${err.message}`);
    }
  }
});

export const kiss   = createActionCommand('kiss',   'kiss',   '💋');
export const hug    = createActionCommand('hug',    'hug',    '🤗');
export const slap   = createActionCommand('slap',   'slap',   '🖐️');
export const pat    = createActionCommand('pat',    'pat',    '🫳');
export const cuddle = createActionCommand('cuddle', 'cuddle', '🫂');
export const blush  = createActionCommand('blush',  'blush',  '😊');
export const smile  = createActionCommand('smile',  'smile',  '😁');
export const wave   = createActionCommand('wave',   'wave',   '👋');