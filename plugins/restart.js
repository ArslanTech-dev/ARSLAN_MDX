/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🔄 RESTART.JS — ARSLAN MDX · Bot-Hosting API Restart            ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: restart, reboot, refresh                              ║
 * ║  Access: SUPER OWNERS ONLY                                       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
import { CONFIG } from '../config.js';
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

export const restart = {
    name: 'restart',
    aliases: ['reboot', 'refresh'],
    async run(ctx) {
        // 🔒 Super Owner Check
        const senderNumber = String(ctx.sender).split('@')[0].split(':')[0].replace(/\D/g, '');
        const superOwners = (CONFIG.SUPER_OWNERS || []).map(n => String(n).replace(/\D/g, ''));

        if (!superOwners.includes(senderNumber)) {
            return ctx.reply(
                `┌─❍「 ❌ *${bold('ACCESS DENIED')}* 」❍─┐\n` +
                `│ 👤 *User:* @${senderNumber}\n` +
                `│ 🛡️ *Reason:* Super Owner Only\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        try { await ctx.react('🔄'); } catch {}

        const { API_KEY, DEPLOYMENT_ID } = CONFIG.HOSTING_API || {};

        // 🚀 API RESTART (No Cooldown)
        if (API_KEY && DEPLOYMENT_ID) {
            const waitMsg = await ctx.reply(
                `┌─❍「 🔄 *${bold('SYSTEM REBOOTING')}* 」❍─┐\n` +
                `│ 👑 *Auth :* Super Owner Verified\n` +
                `│ ⚡ *Engine :* Bot-Hosting API\n` +
                `│ ⏳ *Status :* Sending Signal...\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
            
            try {
                // Bot-Hosting Power API Call
                await axios.post(
                    `https://bot-hosting.net/api/v1/deployments/${DEPLOYMENT_ID}/power`,
                    { signal: 'restart' },
                    {
                        headers: {
                            'Authorization': `Bearer ${API_KEY}`,
                            'Content-Type': 'application/json',
                            'Accept': 'application/json'
                        },
                        timeout: 10000
                    }
                );
                logger.success(`[RESTART] Bot-Hosting API restart signal sent successfully.`);
                
                // Update message to Success
                await ctx.sock.sendMessage(ctx.from, {
                    text: `┌─❍「 ✅ *${bold('SIGNAL SENT')}* 」❍─┐\n` +
                          `│ 🚀 *Info:* Panel is restarting the bot.\n` +
                          `│ ⏱️ *ETA:* 5-10 seconds.\n` +
                          `└───────────────────────┘\n\n` +
                          `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                    edit: waitMsg.key
                }).catch(() => {});
                
                // Panel khud bot ko kill karke restart karega, isliye process exit ki zaroorat nahi.
            } catch (apiErr) {
                logger.error(`[RESTART] API failed: ${apiErr.message}. Status: ${apiErr.response?.status}`);
                
                await ctx.sock.sendMessage(ctx.from, {
                    text: `┌─❍「 ❌ *${bold('API FAILED')}* 」❍─┐\n` +
                          `│ ⚠️ *Code :* ${apiErr.response?.status || 'Error'}\n` +
                          `│ 🛠️ *Action :* Forcing Local Crash...\n` +
                          `└───────────────────────┘\n\n` +
                          `> 💫 _POWERED BY ARSLAN MD_ 💫`,
                    edit: waitMsg.key
                }).catch(() => {});
                
                setTimeout(() => process.exit(1), 1500);
            }
        } 
        // 🚀 FALLBACK RESTART (Agar API keys nahi hain)
        else {
            const waitMsg = await ctx.reply(
                `┌─❍「 🔄 *${bold('LOCAL REBOOT')}* 」❍─┐\n` +
                `│ 👑 *Auth :* Super Owner Verified\n` +
                `│ ⚠️ *Note :* API Keys Missing\n` +
                `│ ⏳ *Status :* Restarting process...\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );

            setTimeout(() => {
                logger.warn(`[RESTART] Local restart initiated.`);
                process.exit(1); 
            }, 2000);
        }
    }
};