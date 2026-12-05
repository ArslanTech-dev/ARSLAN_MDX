/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  👁️‍🗨️ STATUS.JS — ARSLAN MDX · Secret Status Downloader          ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: status (st) [Owner Only]                              ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { statusCache } from '../handlers/message.js';
import { cleanJid } from '../utils/helper.js';
import { readDb, writeDb } from '../utils/database.js'; // 🔑 Toggle ke liye DB import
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

export const status = {
    name: 'status',
    aliases: ['st', 'savestatus'],
    ownerOnly: true, 
    async run(ctx) {
        const arg = ctx.args[0]?.toLowerCase();

        // 🆕 AUTO-MODE TOGGLE ON/OFF
        if (arg === 'on' || arg === 'off') {
            const isOn = arg === 'on';
            try {
                const db = await readDb() || {};
                if (!db.global_settings) db.global_settings = {};
                db.global_settings.autoStatus = isOn;
                await writeDb(db);
                
                const ui = `┌─❍「 🪾 *${bold('AUTO STATUS')}* 」❍─┐\n` +
                           `│ Status : ${isOn ? '✅ ON' : '❌ OFF'}\n` +
                           `└───────────────────────┘\n\n` +
                           `> ${isOn ? 'Ab har status automatically download hoga.' : 'Ab sirf liked statuses download honge.'}\n\n` +
                           `> 💫 _POWERED BY ARSLAN MD_ 💫`;
                return ctx.reply(ui);
            } catch (err) {
                return ctx.reply(`> ❌ DB Update failed: ${err.message}`);
            }
        }

        // ─── AGAR KOI NUMBER DIYA HAI (e.g. .status 1) ───
        if (arg && !isNaN(arg)) {
            const index = parseInt(arg) - 1;
            
            if (index < 0 || index >= statusCache.length) {
                return ctx.reply(`> ❌ *${bold('INVALID NUMBER')}*\n> ╰─➤ Status list mein ye number mojood nahi hai.`);
            }

            try { await ctx.react('⏳'); } catch {}
            
            const targetStatus = statusCache[index];

            try {
                const buffer = await downloadMediaMessage(targetStatus.msg, 'buffer', {}, { logger, reuploadRequest: ctx.sock.updateMediaMessage });
                if (!buffer || buffer.length === 0) throw new Error('Empty media');

                const type = targetStatus.type;
                const senderName = targetStatus.pushName;
                const senderJid = cleanJid(targetStatus.sender);

                const caption = 
                    `┌─❍「 🪾 *${bold('SECRET STATUS')}* 」❍─┐\n` +
                    `│ 👤 *From :* ${senderName}\n` +
                    `│ 🔢 *Number:* +${senderJid}\n` +
                    `└───────────────────────┘\n\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`;

                if (type === 'imageMessage') await ctx.send({ image: buffer, caption });
                else if (type === 'videoMessage') await ctx.send({ video: buffer, caption });
                else if (type === 'audioMessage') await ctx.send({ audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });
                else await ctx.reply(`> ❌ Ye media type support nahi karta.`);

                try { await ctx.react('✅'); } catch {}
            } catch (err) {
                logger.error(`[STATUS] Download failed: ${err.message}`);
                try { await ctx.react('❌'); } catch {}
                await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ Status expire ho chuka hai.`);
            }
            return;
        }

        // ─── AGAR KOI ARGUMENT NAHI HAI (List Dikhao) ───
        if (statusCache.length === 0) {
            return ctx.reply(
                `┌─❍「 👁️‍🗨️ *${bold('STATUS SAVER')}* 」❍─┐\n` +
                `│ ⚠️ Abhi tak koi status save nahi hua.\n` +
                `│ Kisi ke status aane ka intezar karein.\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        let listText = `┌─❍「 👁️‍🗨️ *${bold('RECENT STATUSES')}* 」❍─┐\n`;
        
        statusCache.forEach((st, i) => {
            let icon = '📁';
            if (st.type === 'imageMessage') icon = '🖼️';
            else if (st.type === 'videoMessage') icon = '🎬';
            else if (st.type === 'audioMessage') icon = '🎵';

            const timeAgo = Math.floor((Date.now() - st.timestamp) / 60000);
            const timeStr = timeAgo < 1 ? 'Just now' : `${timeAgo}m ago`;

            listText += `│ *${i + 1}.* ${icon} ${st.pushName} (${timeStr})\n`;
        });
        
        listText += `└───────────────────────┘\n\n`;
        listText += `> 💡 *${bold('HOW TO USE')}*\n`;
        listText += `> ╰─➤ \`.status 1\` (pehla status download karein)\n`;
        listText += `> ╰─➤ \`.status on/off\` (Auto-mode toggle karein)\n\n`;
        listText += `> 💫 _POWERED BY ARSLAN MD_ 💫`;

        await ctx.reply(listText);
    }
};