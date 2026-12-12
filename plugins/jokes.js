/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  😂 JOKES.JS — ARSLAN MDX · Random Joke Generator                ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: joke (j) [category]                                   ║
 * ║  API: JokeAPI (Free, No Key)                                     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import axios from 'axios';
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

const CATEGORIES = ['Programming', 'Misc', 'Pun', 'Spooky', 'Christmas'];
const cooldowns = new Map();

export const joke = {
    name: 'joke',
    aliases: ['j', 'funny'],
    async run(ctx) {
        const catInput = ctx.args[0]?.toLowerCase();
        let category = 'Any';

        if (catInput) {
            const match = CATEGORIES.find(c => c.toLowerCase() === catInput);
            if (!match) {
                return ctx.reply(
                    `> 😂 *${bold('JOKE CATEGORIES')}*\n` +
                    `> ────────────────\n` +
                    `> ▸ \`.joke\` (Random)\n` +
                    `> ▸ \`.joke programming\`\n` +
                    `> ▸ \`.joke pun\`\n` +
                    `> ▸ \`.joke misc\`\n` +
                    `> ▸ \`.joke spooky\`\n` +
                    `> ▸ \`.joke christmas\`\n` +
                    `> ────────────────\n` +
                    `> 💫 _POWERED BY ARSLAN MD_ 💫`
                );
            }
            category = match;
        }

        // Cooldown (3 sec per user)
        const key = ctx.sender;
        if (cooldowns.has(key) && Date.now() - cooldowns.get(key) < 3000) {
            return;
        }
        cooldowns.set(key, Date.now());

        try { await ctx.react('😂'); } catch {}

        try {
            const res = await axios.get(`https://v2.jokeapi.dev/joke/${category}`, {
                params: {
                    safe-mode: '',
                    blacklistFlags: 'nsfw,religious,political,racist,sexist,explicit'
                },
                timeout: 10000
            });

            const data = res.data;

            if (!data || data.error) {
                throw new Error('Joke API returned an error.');
            }

            let jokeText = '';

            if (data.type === 'single') {
                // Single-line joke
                jokeText = data.joke;
            } else if (data.type === 'twopart') {
                // Two-part joke
                jokeText = `*${data.setup}*\n\n_${data.delivery}_`;
            } else {
                throw new Error('Unknown joke format.');
            }

            const caption = 
                `┌─❍「 😂 *${bold('RANDOM JOKE')}* 」❍─┐\n` +
                `│ 🏷️ *Category:* ${data.category || category}\n` +
                `│ ────────────────\n` +
                `│ ${jokeText}\n` +
                `│ ────────────────\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            await ctx.reply(caption);

            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[JOKE] Error: ${err.message}`);
            try { await ctx.react('❌'); } catch {}
            await ctx.reply(`> ❌ *${bold('FAILED')}*\n> ╰─➤ Could not fetch a joke. Try again later.`);
        }
    }
};