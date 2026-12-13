/**
 * 😂 JOKES.JS — ARSLAN MDX · Random Joke Generator
 */

import axios from 'axios';
import logger from '../utils/logger.js';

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
                return ctx.reply(`> 😂 *JOKE CATEGORIES*\n> ▸ .joke\n> ▸ .joke programming\n> ▸ .joke pun\n> ▸ .joke misc\n> ▸ .joke spooky\n> ▸ .joke christmas`);
            }
            category = match;
        }

        const key = ctx.sender;
        if (cooldowns.has(key) && Date.now() - cooldowns.get(key) < 3000) return;
        cooldowns.set(key, Date.now());

        try { await ctx.react('😂'); } catch {}

        try {
            const res = await axios.get(`https://v2.jokeapi.dev/joke/${category}`, {
                params: { 'safe-mode': '', blacklistFlags: 'nsfw,religious,political,racist,sexist,explicit' },
                timeout: 10000
            });

            const data = res.data;
            if (!data || data.error) throw new Error('API Error');

            let jokeText = data.type === 'single' ? data.joke : `*${data.setup}*\n\n_${data.delivery}_`;

            const caption = 
                `┌─❍「 😂 *RANDOM JOKE* 」❍─┐\n` +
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
            await ctx.reply(`> ❌ *FAILED*\n> ╰─➤ Could not fetch a joke.`);
        }
    }
};