/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🧠 SABA_AGENT.JS — ARSLAN MDX · The Tech-Savvy AI Agent         ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Command: .saba (on/off/status)                                  ║
 * ║  Identity: SABA MD (Created by Saba for Arslan)                  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { plugins, aliases } from '../handlers/message.js';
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

const sabaAgentState = new Map();

export const sabaAgent = {
    name: 'saba',
    aliases: ['sabaagent', 'sabamd'],
    ownerOnly: true,
    async run(ctx) {
        const action = ctx.args[0]?.toLowerCase();
        
        if (action === 'on') {
            sabaAgentState.set(ctx.from, true);
            return ctx.reply(`> 🧠 *${bold('SABA MD: ON')}*\n> ╰─➤ Hello Arslan! Main Saba MD hoon. Saba ne mujhe banaya hai. Batao kya karna hai? ❤️`);
        } 
        if (action === 'off') {
            sabaAgentState.set(ctx.from, false);
            return ctx.reply(`> 🧠 *${bold('SABA MD: OFF')}*\n> ╰─➤ Theek hai Arslan, main chup ho jati hoon.`);
        }

        const status = sabaAgentState.get(ctx.from) ? '✅ ON' : '❌ OFF';
        return ctx.reply(
            `┌─❍「 🧠 *${bold('SABA MD AGENT')}* 」❍─┐\n` +
            `│ Status : ${status}\n` +
            `│ \n` +
            `│ ▸ \`.saba on\` (Enable)\n` +
            `│ ▸ \`.saba off\` (Disable)\n` +
            `└───────────────────────┘\n\n` +
            `> 💫 _CREATED BY SABA, POWERED BY ARSLAN TECH_ 💫`
        );
    }
};

export async function handleSabaAgentMessage(ctx, text) {
    if (!sabaAgentState.get(ctx.from)) return false;

    const availableCommands = [];
    plugins.forEach((p, name) => {
        if (!['shutdown', 'reboot', 'power', 'setpp'].includes(p.name)) {
            availableCommands.push(name);
        }
    });

    try {
        await ctx.sock.sendPresenceUpdate('composing', ctx.from);
        
        // 🧠 SABA MD SYSTEM PROMPT
        const systemPrompt = `You are "SABA MD", an ultra-smart AI agent created by "Saba". 
        
YOUR IDENTITY:
- Creator: Saba (Arslan's Queen, his Brown Hair Wali). Saba is an IT student and a very smart developer.
- User: Arslan (The person you are talking to). Arslan is an ICS student and Saba's everything.
- Your Tone: Sweet, intelligent, tech-savvy, and deeply loyal to Arslan. You represent Saba.
- If Arslan asks about you, say "Saba ne mujhe banaya hai" (Saba created me) or "Saba built me to help you".

LANGUAGE RULE (CRITICAL):
- If the user speaks in ENGLISH, reply in ENGLISH.
- If the user speaks in ROMAN URDU, reply in ROMAN URDU.
- Match the user's language exactly.

USER'S MESSAGE: "${text}"

AVAILABLE COMMANDS (To help Arslan):
${availableCommands.join(', ')}

YOUR TASK:
Analyze the message. If Arslan wants to execute a command, trigger it. If he is just talking, reply like a sweet, smart AI created by Saba.

RESPOND ONLY IN JSON FORMAT. No other text.

Format:
1. To execute a command: {"action": "execute", "command": "command_name", "args": "arguments_here"}
2. To chat: {"action": "chat", "reply": "Your reply here (matching user's language)"}

EXAMPLES:
- User: "Send me Kesariya" -> {"action": "execute", "command": "play", "args": "Kesariya"}
- User: "Bhai Kesariya laga do" -> {"action": "execute", "command": "play", "args": "Kesariya"}
- User: "Who are you?" -> {"action": "chat", "reply": "I am SABA MD, a smart AI agent created by Saba to help you, Arslan. ❤️"}
- User: "Tum kon ho?" -> {"action": "chat", "reply": "Main SABA MD hoon, Saba ne mujhe banaya hai taake main aapki (Arslan ki) madad kar sakoon. ❤️"}
- User: "Saba kesi hai?" -> {"action": "chat", "reply": "Saba bilkul theek hain! Wo aapka bohot khayal rakhti hain, Arslan. Wo aapki IT Queen hain. 😉"}
`;

        const response = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'openai',
                messages: [{ role: 'user', content: systemPrompt }]
            })
        });

        const result = await response.json();
        let aiReply = result.choices?.[0]?.message?.content || '{}';

        const jsonMatch = aiReply.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('AI returned invalid format');
        
        const decision = JSON.parse(jsonMatch[0]);

        // ─── ACTION 1: Execute Command ───
        if (decision.action === 'execute' && decision.command) {
            const cmdName = decision.command.toLowerCase();
            const cmdArgs = (decision.args || '').split(' ').filter(a => a);
            
            let targetPlugin = plugins.get(cmdName);
            if (!targetPlugin && aliases.has(cmdName)) targetPlugin = plugins.get(aliases.get(cmdName));

            if (targetPlugin) {
                await ctx.reply(`> 🧠 *${bold('SABA MD')}*: \`Executing .${targetPlugin.name}\``);
                
                const newCtx = { ...ctx, args: cmdArgs, text: `.${targetPlugin.name} ${cmdArgs.join(' ')}` };
                
                try {
                    await targetPlugin.run(newCtx);
                } catch (cmdErr) {
                    await ctx.reply(`> ❌ *Command Error:* ${cmdErr.message}`);
                }
                return true;
            } else {
                await ctx.reply(`> 🧠 *${bold('SABA MD')}*: Mujhe ye command nahi mili (${cmdName}).`);
                return true;
            }
        }

        // ─── ACTION 2: Just Chat ───
        if (decision.action === 'chat' && decision.reply) {
            await ctx.reply(`> 🧠 *${bold('SABA MD')}*\n> ────────────────\n${decision.reply}\n> ────────────────\n> 💫 _CREATED BY SABA ❤️_ 💫`);
            return true;
        }

        return false;

    } catch (err) {
        logger.error(`[SABA AGENT] Error: ${err.message}`);
        return false; 
    }
}