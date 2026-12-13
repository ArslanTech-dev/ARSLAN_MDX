/**
 * 🔄 RESTART.JS — ARSLAN MDX · Super Owner Restart
 */

import { CONFIG } from '../config.js';
import logger from '../utils/logger.js';

export const restart = {
    name: 'restart',
    aliases: ['reboot', 'refresh'],
    async run(ctx) {
        // Sirf Super Owner check
        const senderNumber = String(ctx.sender).split('@')[0].split(':')[0].replace(/\D/g, '');
        const superOwners = (CONFIG.SUPER_OWNERS || []).map(n => String(n).replace(/\D/g, ''));

        if (!superOwners.includes(senderNumber)) {
            return ctx.reply(`> ❌ *ACCESS DENIED*\n> ╰─➤ Ye command sirf *Super Owners* ke liye hai.`);
        }

        try { await ctx.react('🔄'); } catch {}

        await ctx.reply(
            `┌─❍「 🔄 *BOT RESTARTING* 」❍─┐\n` +
            `│ ⏳ *Status:* Restarting deployment...\n` +
            `│ 👑 *Auth:* Super Owner Verified\n` +
            `│ 🚀 *Info:* Bot will be online in 5-10 seconds.\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`
        );

        // 🔑 EXIT CODE 0 (Normal Shutdown) taake hosting auto-restart kare
        setTimeout(() => {
            logger.warn(`[RESTART] Graceful shutdown initiated by Super Owner.`);
            process.exit(0); 
        }, 2000);
    }
};