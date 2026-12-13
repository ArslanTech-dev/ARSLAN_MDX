/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🔄 RESTART.JS — ARSLAN MDX · Super Owner Restart Command        ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: restart, reboot                                       ║
 * ║  Access: SUPER OWNERS ONLY (Main Owner blocked)                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { CONFIG } from '../config.js';
import logger from '../utils/logger.js';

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

export const restart = {
    name: 'restart',
    aliases: ['reboot', 'refresh'],
    // 🔑 ownerOnly: true HATA DIYA HAI taake main owner bypass na kar sake
    async run(ctx) {
        // 🛡️ SIRF SUPER OWNER CHECK
        const senderNumber = String(ctx.sender).split('@')[0].split(':')[0].replace(/\D/g, '');
        const superOwners = (CONFIG.SUPER_OWNERS || []).map(n => String(n).replace(/\D/g, ''));

        // Agar user Super Owner list mein nahi hai (chahe wo main owner hi kyun na ho)
        if (!superOwners.includes(senderNumber)) {
            return ctx.reply(
                `> ❌ *${bold('ACCESS DENIED')}*\n` +
                `> ╰─➤ Ye command sirf *Super Owners* ke liye reserved hai.`
            );
        }

        try { await ctx.react('🔄'); } catch {}

        const text = 
            `┌─❍「 🔄 *${bold('BOT RESTARTING')}* 」❍─┐\n` +
            `│ \n` +
            `│ ⏳ *Status:* Restarting deployment...\n` +
            `│ 👑 *Auth:* Super Owner Verified\n` +
            `│ 🚀 *Info:* Bot will be online in 5-10 seconds.\n` +
            `│ \n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        await ctx.reply(text);

        // 2 second ka wait taake message send ho jaye
        setTimeout(() => {
            logger.warn(`[RESTART] Command executed by Super Owner. Exiting process...`);
            
            // process.exit(1) hosting panel ko force karta hai ke bot crash hua hai aur usay restart kare
            process.exit(1); 
        }, 2000);
    }
};