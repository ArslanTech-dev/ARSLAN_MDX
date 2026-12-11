import { plugins, aliases, activeAgents } from '../handlers/message.js';
import logger from '../utils/logger.js';

const BOLD = { '0':'𝟎','1':'𝟏','2':'𝟐','3':'𝟑','4':'𝟒','5':'𝟓','6':'𝟔','7':'𝟕','8':'𝟖','9':'𝟗','A':'𝐀','B':'𝐁','C':'𝐂','D':'𝐃','E':'𝐄','F':'𝐅','G':'𝐆','H':'𝐇','I':'𝐈','J':'𝐉','K':'𝐊','L':'𝐋','M':'𝐌','N':'𝐍','O':'𝐎','P':'𝐏','Q':'𝐐','R':'𝐑','S':'𝐒','T':'𝐓','U':'𝐔','V':'𝐕','W':'𝐖','X':'𝐗','Y':'𝐘','Z':'𝐙','a':'𝐚','b':'𝐛','c':'𝐜','d':'𝐝','e':'𝐞','f':'𝐟','g':'𝐠','h':'𝐡','i':'𝐢','j':'𝐣','k':'𝐤','l':'𝐥','m':'𝐦','n':'𝐧','o':'𝐨','p':'𝐩','q':'𝐪','r':'𝐫','s':'𝐬','t':'𝐭','u':'𝐮','v':'𝐯','w':'𝐰','x':'𝐱','y':'𝐲','z':'𝐳' };
const bold = (s) => String(s).replace(/[0-9A-Za-z]/g, (c) => BOLD[c] || c);

// ═══════════════════════════════════════════════════════════════════
// 🌐 AI API (Dave Tech + Pollinations Fallback)
// ═══════════════════════════════════════════════════════════════════
const DAVE_AI_URL = 'https://obitotechapis.devs.surf/ai/chat'; // 🔑 Exact path docs se check karo
const POLLINATIONS_URL = 'https://text.pollinations.ai/openai';

async function callAI(prompt) {
    // 1. Try Dave Tech API
    try {
        const res = await fetch(`${DAVE_AI_URL}?prompt=${encodeURIComponent(prompt)}`, { timeout: 10000 });
        const data = await res.json();
        const text = data?.response || data?.result || data?.answer || data?.message;
        if (text) return text;
    } catch (e) { /* ignore */ }

    // 2. Fallback to Pollinations
    try {
        const res = await fetch(POLLINATIONS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: 'openai', messages: [{ role: 'user', content: prompt }] })
        });
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return text;
    } catch (e) { /* ignore */ }

    throw new Error('AI servers are busy.');
}

// ═══════════════════════════════════════════════════════════════════
// 🛠️ COMMAND HANDLER
// ═══════════════════════════════════════════════════════════════════
export const agent = {
    name: 'agent',
    aliases: ['jarvis', 'arslanmd'],
    ownerOnly: true,
    async run(ctx) {
        const action = ctx.args[0]?.toLowerCase();
        
        if (action === 'on') {
            activeAgents.set(ctx.from, 'arslan');
            return ctx.reply(`> 🧠 *${bold('ARSLAN MD: ON')}*\n> ╰─➤ Main ARSLAN MD hoon. Ab aap normal baat karein, main khud commands chalaunga.`);
        } 
        if (action === 'off') {
            activeAgents.delete(ctx.from);
            return ctx.reply(`> 🧠 *${bold('ARSLAN MD: OFF')}*\n> ╰─➤ Ab main sirf commands sununga.`);
        }

        const status = activeAgents.get(ctx.from) === 'arslan' ? '✅ ON' : '❌ OFF';
        return ctx.reply(
            `┌─❍「 🧠 *${bold('ARSLAN MD AGENT')}* 」❍─┐\n` +
            `│ Status : ${status}\n` +
            `│ ▸ \`.agent on\` (Enable)\n` +
            `│ ▸ \`.agent off\` (Disable)\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _POWERED BY ARSLAN TECH_ 💫`
        );
    }
};

// ═══════════════════════════════════════════════════════════════════
// 🧠 AI BRAIN (Message Handler)
// ═══════════════════════════════════════════════════════════════════
export async function handleAgentMessage(ctx, text) {
    const availableCommands = [];
    plugins.forEach((p, name) => {
        if (!['shutdown', 'reboot', 'power', 'setpp'].includes(p.name)) availableCommands.push(name);
    });

    try {
        await ctx.sock.sendPresenceUpdate('composing', ctx.from);

        const systemPrompt = `You are "ARSLAN MD", an AI agent for a WhatsApp bot.
IDENTITY: Creator is Arslan Tech. Owner is Arslan. Saba is Arslan's Queen (Brown Hair Wali).
LANGUAGE: Reply in English if user speaks English. Reply in Roman Urdu if user speaks Urdu.

USER MESSAGE: "${text}"
COMMANDS: ${availableCommands.join(', ')}

TASK:
1. If the user wants a command executed, reply EXACTLY:
[EXECUTE: command_name | arguments]
Example: [EXECUTE: play | Kesariya]

2. If the user is just chatting, reply normally in the user's language. DO NOT use brackets.

EXAMPLES:
- User: "Play Kesariya" -> [EXECUTE: play | Kesariya]
- User: "Who is Saba?" -> Saba is Arslan's Queen and the love of his life. ❤️
- User: "Bhai Kesariya laga do" -> [EXECUTE: play | Kesariya]
- User: "Saba kon hai?" -> Saba Arslan bhai ki jaan hain, unki Queen. ❤️
`;

        const aiReply = await callAI(systemPrompt);
        if (!aiReply) return false;

        // Execute command?
        const match = aiReply.match(/\[EXECUTE:\s*([a-zA-Z0-9_]+)\s*\|\s*(.*?)\]/i);
        if (match) {
            const cmdName = match[1].toLowerCase();
            const cmdArgs = match[2].trim().split(' ').filter(a => a);
            let target = plugins.get(cmdName) || plugins.get(aliases.get(cmdName));

            if (target) {
                await ctx.reply(`> 🧠 *${bold('ARSLAN MD')}*: \`Executing .${target.name}\``);
                const newCtx = { ...ctx, args: cmdArgs, text: `.${target.name} ${cmdArgs.join(' ')}` };
                try { await target.run(newCtx); } catch (e) { await ctx.reply(`> ❌ Error: ${e.message}`); }
                return true;
            }
        }

        // Normal chat
        await ctx.reply(`> 🧠 *${bold('ARSLAN MD')}*\n> ────────────────\n${aiReply}\n> ────────────────\n> 💫 _POWERED BY ARSLAN TECH_ 💫`);
        return true;

    } catch (err) {
        logger.error(`[ARSLAN AGENT] Error: ${err.message}`);
        return false;
    }
}