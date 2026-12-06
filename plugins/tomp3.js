/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  🎵 TOMP3.JS — ARSLAN MDX · Video to Audio Converter             ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║  Commands: tomp3, toaudio, v2a                                   ║
 * ║  Feature: Video reply ko MP3 Audio mein convert karna            ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

import { downloadMediaMessage } from '@whiskeysockets/baileys';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import logger from '../utils/logger.js';

// 🔑 Set FFmpeg Path
ffmpeg.setFfmpegPath(ffmpegPath.path);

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

// ═══════════════════════════════════════════════════════════════════
// 🎬 FFMPEG CONVERSION LOGIC
// ═══════════════════════════════════════════════════════════════════
async function convertVideoToMp3(videoBuffer) {
    return new Promise((resolve, reject) => {
        const tempDir = os.tmpdir();
        const id = crypto.randomBytes(6).toString('hex');
        const inPath = path.join(tempDir, `v2a_in_${id}.mp4`);
        const outPath = path.join(tempDir, `v2a_out_${id}.mp3`);

        // Video ko temp file mein save karo
        fs.writeFileSync(inPath, videoBuffer);

        ffmpeg(inPath)
            .noVideo() // Video track hata do
            .audioCodec('libmp3lame') // MP3 codec
            .audioBitrate('128k') // 128kbps quality
            .format('mp3')
            .save(outPath)
            .on('end', () => {
                try {
                    const audioBuffer = fs.readFileSync(outPath);
                    // Temp files delete karo
                    fs.unlinkSync(inPath);
                    fs.unlinkSync(outPath);
                    resolve(audioBuffer);
                } catch (err) {
                    reject(new Error('File read error after conversion'));
                }
            })
            .on('error', (err) => {
                // Error aane par bhi temp files delete karo
                if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
                if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
                reject(err);
            });
    });
}

// ═══════════════════════════════════════════════════════════════════
// 🚀 MAIN COMMAND
// ═══════════════════════════════════════════════════════════════════
export const tomp3 = {
    name: 'tomp3',
    aliases: ['toaudio', 'v2a', 'extractaudio'],
    async run(ctx) {
        const m = ctx.msg?.message || {};
        const ctxInfo = m.extendedTextMessage?.contextInfo;
        const quoted = ctxInfo?.quotedMessage;

        // 1. Check karo ke reply kiya gaya hai ya nahi
        if (!quoted) {
            return ctx.reply(
                `┌─❍「 🎵 *${bold('VIDEO TO AUDIO')}* 」❍─┐\n` +
                `│ ⚠️ *Usage:* Kisi video ko reply karke \`.tomp3\` likhein.\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        // 2. Check karo ke reply kiya gaya message Video hai ya nahi
        if (!quoted.videoMessage) {
            return ctx.reply(
                `┌─❍「 ❌ *${bold('INVALID MEDIA')}* 」❍─┐\n` +
                `│ ⚠️ Ye video message nahi hai.\n` +
                `│ ╰─➤ Sirf video ko reply karein.\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }

        // 3. Size Check (Max 50MB video)
        const fileLength = Number(quoted.videoMessage.fileLength || 0);
        if (fileLength > 50 * 1024 * 1024) {
            return ctx.reply(`> ❌ Video 50MB se bari hai. Conversion fail ho sakta hai.`);
        }

        try { await ctx.react('⏳'); } catch {}

        let waitMsg;
        try {
            waitMsg = await ctx.reply(
                `┌─❍「 ⏳ *${bold('CONVERTING')}* 」❍─┐\n` +
                `│ 🎬 Video se audio nikal raha hai...\n` +
                `│ _Please wait up to 30s_\n` +
                `└───────────────────────┘`
            );
        } catch (e) {}

        try {
            // 4. Video download karo
            const fakeMsg = {
                key: { remoteJid: ctx.from, id: ctxInfo.stanzaId, fromMe: false, participant: ctxInfo.participant || ctx.sender },
                message: { videoMessage: quoted.videoMessage }
            };
            
            const videoBuffer = await downloadMediaMessage(
                fakeMsg,
                'buffer',
                {},
                { logger, reuploadRequest: ctx.sock.updateMediaMessage }
            );

            if (!videoBuffer || videoBuffer.length === 0) {
                throw new Error('Video download failed or is empty.');
            }

            // 5. Audio mein convert karo
            const audioBuffer = await convertVideoToMp3(videoBuffer);

            // Wait message delete karo
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});

            // 6. Audio send karo
            const caption = 
                `┌─❍「 🎵 *${bold('AUDIO EXTRACTED')}* 」❍─┐\n` +
                `│ 📁 *Format :* MP3\n` +
                `│ 🎧 *Quality:* 128kbps\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`;

            const audioMsg = await ctx.send({
                audio: audioBuffer,
                mimetype: 'audio/mp4',
                fileName: `Audio_${Date.now()}.mp3`
            });

            await ctx.send({ text: caption }, { quoted: audioMsg });
            
            try { await ctx.react('✅'); } catch {}

        } catch (err) {
            logger.error(`[TOMP3] Error: ${err.message}`);
            if (waitMsg) await ctx.sock.sendMessage(ctx.from, { delete: waitMsg.key }).catch(() => {});
            try { await ctx.react('❌'); } catch {}
            
            await ctx.reply(
                `┌─❍「 ❌ *${bold('FAILED')}* 」❍─┐\n` +
                `│ ⚠️ ${err.message}\n` +
                `└───────────────────────┘\n\n` +
                `> 💫 _POWERED BY ARSLAN MD_ 💫`
            );
        }
    }
};