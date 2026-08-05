// src/index.js - FORCE COPY MODE + DEBUG
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');
const { createWriteStream } = require('fs');
const { promisify } = require('util');
const pipeline = promisify(require('stream').pipeline);

// ============================================
// AUTO DETECT ACTIVE CHANNELS
// ============================================
function detectActiveChannels() {
    const channels = [];
    const channelPatterns = [
        { prefix: 'CHANNEL1_', name: 'channel1' },
        { prefix: 'CHANNEL2_', name: 'channel2' },
        { prefix: 'CHANNEL3_', name: 'channel3' },
        { prefix: 'CHANNEL4_', name: 'channel4' },
        { prefix: 'CHANNEL5_', name: 'channel5' },
    ];

    for (const pattern of channelPatterns) {
        const streamKey = process.env[`${pattern.prefix}STREAM_KEY`];
        const rtmpUrl = process.env[`${pattern.prefix}RTMP_URL`];
        const r2Url = process.env[`${pattern.prefix}R2_URL`];
        const mediaFiles = process.env[`${pattern.prefix}MEDIA_FILES`];
        
        if (streamKey && streamKey.length > 5 && mediaFiles) {
            channels.push({
                name: pattern.name,
                prefix: pattern.prefix,
                streamKey: streamKey,
                rtmpUrl: rtmpUrl || 'rtmp://a.rtmp.youtube.com/live2',
                r2Url: r2Url || '',
                mediaFiles: mediaFiles,
                loopMode: process.env[`${pattern.prefix}LOOP_MODE`] || 'random',
                cacheFolder: process.env[`${pattern.prefix}CACHE_FOLDER`] || `./cache/${pattern.name}`,
            });
        }
    }

    // Format legacy
    const legacyStreamKey = process.env.YOUTUBE_STREAM_KEY;
    const legacyMediaFiles = process.env.MEDIA_FILES;
    const legacyChannelName = process.env.CHANNEL_NAME || 'channel1';
    
    if (legacyStreamKey && legacyStreamKey.length > 5 && legacyMediaFiles) {
        const alreadyExists = channels.some(c => c.streamKey === legacyStreamKey);
        if (!alreadyExists) {
            channels.push({
                name: legacyChannelName,
                prefix: '',
                streamKey: legacyStreamKey,
                rtmpUrl: process.env.YOUTUBE_RTMP_URL || 'rtmp://a.rtmp.youtube.com/live2',
                r2Url: process.env.CHANNEL_R2_URL || '',
                mediaFiles: legacyMediaFiles,
                loopMode: process.env.LOOP_MODE || 'random',
                cacheFolder: process.env.CACHE_FOLDER || `./cache/${legacyChannelName}`,
            });
        }
    }

    return channels;
}

const activeChannels = detectActiveChannels();

console.log('='.repeat(60));
console.log('🔍 SCANNING ACTIVE CHANNELS...');
console.log('='.repeat(60));

if (activeChannels.length === 0) {
    console.log('❌ No active channels found!');
    console.log('');
    console.log('💡 Please configure at least one channel in .env');
    console.log('');
    process.exit(1);
}

console.log(`✅ Found ${activeChannels.length} active channel(s):`);
activeChannels.forEach((channel, index) => {
    console.log(`   ${index + 1}. ${channel.name} (${channel.streamKey.slice(-4)})`);
    console.log(`      📹 ${channel.mediaFiles}`);
    console.log(`      📁 Cache: ${channel.cacheFolder}`);
});
console.log('='.repeat(60));
console.log('');

// ============================================
// GLOBAL CONFIG
// ============================================
const globalConfig = {
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
    youtubeClientId: process.env.YOUTUBE_CLIENT_ID || '',
    youtubeClientSecret: process.env.YOUTUBE_CLIENT_SECRET || '',
    youtubeRefreshToken: process.env.YOUTUBE_REFRESH_TOKEN || '',
    healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL) || 120,
    minFileSize: parseInt(process.env.MIN_FILE_SIZE) || 1024 * 1024,
    ffmpegTimeout: parseInt(process.env.FFMPEG_TIMEOUT_MS) || 15000,
};

// ============================================
// STREAMING ENGINE
// ============================================
class ChannelStreamer {
    constructor(channelConfig) {
        this.config = {
            channelName: channelConfig.name,
            rtmpUrl: channelConfig.rtmpUrl,
            streamKey: channelConfig.streamKey,
            r2PublicUrl: channelConfig.r2Url,
            mediaFiles: channelConfig.mediaFiles,
            loopMode: channelConfig.loopMode,
            cacheFolder: channelConfig.cacheFolder,
            minFileSize: globalConfig.minFileSize,
            ffmpegTimeout: globalConfig.ffmpegTimeout,
            telegramBotToken: globalConfig.telegramBotToken,
            telegramChatId: globalConfig.telegramChatId,
            youtubeClientId: globalConfig.youtubeClientId,
            youtubeClientSecret: globalConfig.youtubeClientSecret,
            youtubeRefreshToken: globalConfig.youtubeRefreshToken,
            healthCheckInterval: globalConfig.healthCheckInterval,
        };

        this.mediaFiles = this.config.mediaFiles.split(',').map(f => f.trim()).filter(f => f);
        
        this.telegramEnabled = !!(this.config.telegramBotToken && this.config.telegramChatId);
        this.youtubeApiEnabled = !!(this.config.youtubeClientId && this.config.youtubeClientSecret && this.config.youtubeRefreshToken);
        
        this.disconnectTimestamp = null;
        this.isFirstStart = true;
        this.lastStreamStatus = 'unknown';
        this.streamStartTime = null;
        this.currentFfmpegProcess = null;
        this.healthCheckInterval = null;
        this.cachedFiles = [];
        this.currentIndex = 0;
        this.isInitialized = false;
        
        this.log = this.log.bind(this);
        this.sendTelegramAlert = this.sendTelegramAlert.bind(this);
        this.checkFileInCache = this.checkFileInCache.bind(this);
        this.getAllCachedFiles = this.getAllCachedFiles.bind(this);
        this.downloadFromCDN = this.downloadFromCDN.bind(this);
        this.getYouTubeAccessToken = this.getYouTubeAccessToken.bind(this);
        this.checkStreamStatus = this.checkStreamStatus.bind(this);
        this.startHealthCheck = this.startHealthCheck.bind(this);
        this.buildFfmpegArgs = this.buildFfmpegArgs.bind(this);
        this.streamFile = this.streamFile.bind(this);
        this.getNextFile = this.getNextFile.bind(this);
        this.start = this.start.bind(this);
    }

    log(msg) {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] [${this.config.channelName}] ${msg}`);
    }

    async sendTelegramAlert(message, isWarning = false) {
        if (!this.telegramEnabled) {
            this.log(`📢 [ALERT] ${message}`);
            return;
        }
        
        try {
            const icon = isWarning ? '⚠️' : 'ℹ️';
            const channelEmoji = this.config.channelName === 'channel1' ? '📺' : '🎬';
            await axios.post(
                `https://api.telegram.org/bot${this.config.telegramBotToken}/sendMessage`,
                {
                    chat_id: this.config.telegramChatId,
                    text: `${icon} <b>${this.config.channelName}</b> ${channelEmoji}\n${message}`,
                    parse_mode: 'HTML'
                },
                { timeout: 10000 }
            );
            this.log(`📨 Telegram alert sent`);
        } catch (error) {
            this.log(`⚠️ Gagal kirim Telegram alert: ${error.message}`);
        }
    }

    checkFileInCache(fileName) {
        const filePath = path.join(this.config.cacheFolder, fileName);
        
        if (!fs.existsSync(filePath)) {
            return { exists: false, reason: 'File not found in cache', filePath: filePath };
        }

        let stats;
        try {
            stats = fs.statSync(filePath);
        } catch (error) {
            return { exists: false, reason: `Cannot read file stats: ${error.message}`, filePath: filePath };
        }

        if (stats.isDirectory()) {
            return { exists: false, reason: 'Path is a directory, not a file', filePath: filePath };
        }

        if (stats.size < this.config.minFileSize) {
            return { exists: false, reason: `File too small (${stats.size} bytes)`, filePath: filePath, size: stats.size };
        }

        return {
            exists: true,
            filePath: filePath,
            size: stats.size,
            sizeMB: (stats.size / 1024 / 1024).toFixed(2),
        };
    }

    getAllCachedFiles() {
        const cached = [];
        const missing = [];
        
        this.log(`🔍 Scanning cache folder: ${this.config.cacheFolder}`);
        
        for (const file of this.mediaFiles) {
            const result = this.checkFileInCache(file);
            if (result.exists) {
                cached.push({
                    fileName: file,
                    filePath: result.filePath,
                    size: result.size,
                    sizeMB: result.sizeMB,
                });
                this.log(`✅ Found in cache: ${file} (${result.sizeMB}MB)`);
            } else {
                missing.push({
                    fileName: file,
                    reason: result.reason
                });
                this.log(`❌ Not in cache: ${file} - ${result.reason}`);
            }
        }
        
        return { cached, missing };
    }

    async downloadFromCDN(fileName) {
        const filePath = path.join(this.config.cacheFolder, fileName);
        const fileDir = path.dirname(filePath);

        if (!fs.existsSync(fileDir)) {
            fs.mkdirSync(fileDir, { recursive: true });
            this.log(`📁 Created folder: ${fileDir}`);
        }

        const cacheCheck = this.checkFileInCache(fileName);
        if (cacheCheck.exists) {
            this.log(`✅ File already in cache: ${fileName} (${cacheCheck.sizeMB}MB)`);
            return cacheCheck.filePath;
        }

        const fileUrl = `${this.config.r2PublicUrl}/${fileName}`;
        this.log(`⬇️ Downloading from R2: ${fileUrl}`);
        this.log(`📂 Target: ${filePath}`);

        try {
            const response = await axios({
                method: 'get',
                url: fileUrl,
                responseType: 'stream',
                timeout: 600000,
                headers: { 'User-Agent': 'HexaStreamer/1.0' },
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            });

            const totalSize = parseInt(response.headers['content-length'] || 0);
            if (totalSize > 0) {
                this.log(`📦 File size: ${(totalSize / 1024 / 1024).toFixed(2)}MB`);
            }

            const writer = createWriteStream(filePath);
            let downloaded = 0;

            response.data.on('data', (chunk) => {
                downloaded += chunk.length;
                if (downloaded % (10 * 1024 * 1024) < chunk.length) {
                    const percent = totalSize > 0 ? (downloaded / totalSize * 100).toFixed(1) : '?';
                    this.log(`📥 Download progress: ${(downloaded / 1024 / 1024).toFixed(2)}MB / ${(totalSize / 1024 / 1024).toFixed(2)}MB (${percent}%)`);
                }
            });

            await pipeline(response.data, writer);

            const stats = fs.statSync(filePath);
            if (stats.size < this.config.minFileSize) {
                throw new Error(`Downloaded file too small (${stats.size} bytes)`);
            }

            this.log(`✅ Downloaded to cache: ${fileName} (${(stats.size / 1024 / 1024).toFixed(2)}MB)`);
            return filePath;
            
        } catch (error) {
            this.log(`❌ Download failed: ${error.message}`);
            if (fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                    this.log(`🗑️ Removed incomplete file: ${fileName}`);
                } catch (unlinkError) {
                    this.log(`⚠️ Failed to remove incomplete file: ${unlinkError.message}`);
                }
            }
            throw error;
        }
    }

    async getYouTubeAccessToken() {
        if (!this.youtubeApiEnabled) return null;
        try {
            const params = new URLSearchParams({
                client_id: this.config.youtubeClientId,
                client_secret: this.config.youtubeClientSecret,
                refresh_token: this.config.youtubeRefreshToken,
                grant_type: 'refresh_token'
            });
            const res = await axios.post('https://oauth2.googleapis.com/token', params, { timeout: 15000 });
            return res.data.access_token;
        } catch (error) {
            this.log(`❌ Gagal dapat access token: ${error.message}`);
            return null;
        }
    }

    async checkStreamStatus() {
        if (!this.youtubeApiEnabled) return null;
        
        try {
            const token = await this.getYouTubeAccessToken();
            if (!token) return null;
            
            const headers = { Authorization: `Bearer ${token}` };
            
            const streams = await axios.get('https://www.googleapis.com/youtube/v3/liveStreams', {
                params: { part: 'cdn,id,status', mine: 'true' },
                headers, 
                timeout: 15000
            });
            
            let streamId = null;
            for (const s of streams.data.items || []) {
                if (s.cdn && s.cdn.ingestionInfo && s.cdn.ingestionInfo.streamName === this.config.streamKey) {
                    streamId = s.id;
                    break;
                }
            }
            
            if (!streamId) {
                return 'not_found';
            }
            
            const bcasts = await axios.get('https://www.googleapis.com/youtube/v3/liveBroadcasts', {
                params: { part: 'id,status,snippet', mine: 'true' },
                headers, 
                timeout: 15000
            });
            
            let broadcastStatus = null;
            let broadcastId = null;
            for (const b of bcasts.data.items || []) {
                if (b.contentDetails && b.contentDetails.boundStreamId === streamId) {
                    broadcastStatus = b.status.lifeCycleStatus;
                    broadcastId = b.id;
                    break;
                }
            }
            
            if (!broadcastStatus) {
                return 'no_broadcast';
            }
            
            return {
                status: broadcastStatus,
                broadcastId: broadcastId,
            };
            
        } catch (error) {
            this.log(`❌ Gagal cek status stream: ${error.message}`);
            return null;
        }
    }

    startHealthCheck() {
        if (!this.youtubeApiEnabled) {
            this.log('ℹ️ Health check nonaktif (YouTube API tidak dikonfigurasi)');
            return;
        }
        
        this.healthCheckInterval = setInterval(async () => {
            const status = await this.checkStreamStatus();
            
            if (!status || status === 'not_found' || status === 'no_broadcast') {
                return;
            }
            
            if (typeof status === 'object') {
                const currentStatus = status.status;
                
                if (currentStatus !== this.lastStreamStatus) {
                    const statusText = {
                        'live': 'LIVE ✅',
                        'testing': 'TESTING 🔵',
                        'ready': 'READY ⏳',
                        'complete': 'BERAKHIR ⛔',
                        'revoked': 'DICABUT 🚫'
                    }[currentStatus] || currentStatus;
                    
                    let message = `Status Broadcast: <b>${statusText}</b>\n`;
                    message += `Broadcast ID: ${status.broadcastId}`;
                    
                    if (currentStatus === 'complete' || currentStatus === 'revoked') {
                        message += `\n📌 <b>Silahkan start manual di YouTube Studio!</b>`;
                        await this.sendTelegramAlert(message, true);
                    } else {
                        await this.sendTelegramAlert(message);
                    }
                    
                    this.lastStreamStatus = currentStatus;
                }
            }
        }, this.config.healthCheckInterval * 1000);
        
        this.log(`✅ Health check aktif (cek setiap ${this.config.healthCheckInterval} detik)`);
    }

    // ============================================
    // BUILD FFMPEG ARGS - SAMA PERSIS DENGAN TEST
    // ============================================
    
    buildFfmpegArgs(filePath, outputUrl) {
        // Gunakan command yang SAMA PERSIS dengan test manual
        return [
            '-re',
            '-i', filePath,
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-f', 'flv',
            outputUrl
        ];
    }

    async streamFile(filePath) {
        const fileName = path.basename(filePath);
        const outputUrl = `${this.config.rtmpUrl}/${this.config.streamKey}`;

        if (!fs.existsSync(filePath)) {
            this.log(`❌ File does not exist: ${filePath}`);
            setTimeout(() => this.getNextFile(), 5000);
            return;
        }

        const stats = fs.statSync(filePath);
        if (stats.size < this.config.minFileSize) {
            this.log(`❌ File too small: ${stats.size} bytes`);
            setTimeout(() => this.getNextFile(), 5000);
            return;
        }

        this.log(`✅ File verified: ${filePath} (${(stats.size / 1024 / 1024).toFixed(2)}MB)`);
        this.log(`🎬 Streaming: ${fileName} (COPY MODE)`);
        this.log(`📤 Output: ${outputUrl}`);

        const ffmpegArgs = this.buildFfmpegArgs(filePath, outputUrl);
        
        // LOG FFMPEG COMMAND (untuk debugging)
        this.log(`🔧 FFmpeg command: ffmpeg ${ffmpegArgs.join(' ')}`);
        
        this.log(`🎥 FFmpeg started`);

        this.currentFfmpegProcess = spawn('ffmpeg', ffmpegArgs);
        let firstFrameSeen = false;
        let lastFrameLog = 0;
        let reconnectNotified = false;
        let hasError = false;

        this.currentFfmpegProcess.stderr.on('data', (data) => {
            const msg = data.toString();
            
            // LOG SEMUA OUTPUT FFMPEG (untuk debugging)
            console.log(`[FFMPEG] ${msg.trim()}`);
            
            // Cek error
            if (msg.includes('error') || msg.includes('failed') || msg.includes('Connection') || msg.includes('timeout')) {
                hasError = true;
                console.log(`❌ FFMPEG ERROR DETECTED: ${msg.trim()}`);
            }
            
            if (msg.includes('frame=')) {
                const match = msg.match(/frame=\s*(\d+)/);
                if (match) {
                    const frame = parseInt(match[1]);

                    if (!firstFrameSeen) {
                        firstFrameSeen = true;
                        
                        if (this.disconnectTimestamp !== null) {
                            const downtimeSec = ((Date.now() - this.disconnectTimestamp) / 1000).toFixed(1);
                            this.sendTelegramAlert(
                                `✅ Stream <b>RECONNECT</b> berhasil setelah ${downtimeSec} detik`
                            );
                            this.disconnectTimestamp = null;
                            reconnectNotified = false;
                        }
                        
                        if (this.isFirstStart) {
                            this.streamStartTime = Date.now();
                            this.sendTelegramAlert(
                                `🚀 Stream <b>START</b>\n` +
                                `📹 ${fileName}\n` +
                                `⚡ COPY MODE (0% CPU!)`
                            );
                            this.isFirstStart = false;
                        }
                    }

                    if (frame - lastFrameLog >= 100) {
                        lastFrameLog = frame;
                        const speedMatch = msg.match(/speed=\s*([\d.]+)x/);
                        const speed = speedMatch ? speedMatch[1] : '?';
                        this.log(`📊 Frame: ${frame} | Speed: ${speed}x`);
                    }
                }
            }
        });

        this.currentFfmpegProcess.on('close', async (code) => {
            this.currentFfmpegProcess = null;
            
            if (code === 0) {
                this.log('✅ Stream finished successfully');
                this.log('🔄 Restarting stream...');
                this.disconnectTimestamp = null;
                setTimeout(() => this.getNextFile(), 2000);
            } else {
                this.log(`❌ FFmpeg exited with code ${code}`);
                
                // Jika ada error, log detailnya
                if (hasError) {
                    this.log(`❌ FFmpeg had errors during execution`);
                }
                
                if (!this.isFirstStart && !reconnectNotified) {
                    this.disconnectTimestamp = Date.now();
                    reconnectNotified = true;
                    
                    let errorMsg = `Exit code ${code}`;
                    if (code === 251) {
                        errorMsg = 'RTMP connection failed - broadcast may not be active';
                    }
                    
                    await this.sendTelegramAlert(
                        `🔴 Stream <b>TERPUTUS</b> (${errorMsg})\n` +
                        `📹 ${fileName}\n` +
                        `🔄 Mencoba reconnect dalam 5 detik...\n` +
                        `📌 <b>Pastikan broadcast sudah di-start di YouTube Studio</b>`,
                        true
                    );
                }
                this.isFirstStart = false;
                setTimeout(() => this.streamFile(filePath), 5000);
            }
        });

        this.currentFfmpegProcess.on('error', async (err) => {
            this.currentFfmpegProcess = null;
            this.log(`❌ Process error: ${err.message}`);
            
            if (err.message.includes('spawn ffmpeg ENOENT')) {
                this.log('📝 FFmpeg not found!');
                await this.sendTelegramAlert(`❌ FFmpeg <b>NOT FOUND</b>`, true);
                process.exit(1);
            }
            
            if (!this.isFirstStart && !reconnectNotified) {
                this.disconnectTimestamp = Date.now();
                reconnectNotified = true;
                await this.sendTelegramAlert(
                    `❌ FFmpeg <b>ERROR</b>: ${err.message}\n` +
                    `🔄 Mencoba reconnect...`,
                    true
                );
            }
            this.isFirstStart = false;
            setTimeout(() => this.streamFile(filePath), 10000);
        });

        return this.currentFfmpegProcess;
    }

    async getNextFile() {
        this.log(`🔍 Checking cache...`);
        
        const { cached, missing } = this.getAllCachedFiles();

        if (cached.length === this.mediaFiles.length) {
            this.log(`✅ All ${cached.length} files already in cache!`);
            this.cachedFiles = cached.map(f => f.filePath);
        } else {
            this.log(`📥 ${cached.length}/${this.mediaFiles.length} files in cache. Need to download ${missing.length} file(s).`);
            
            this.cachedFiles = cached.map(f => f.filePath);
            
            for (const file of missing) {
                try {
                    this.log(`⬇️ Downloading missing file: ${file.fileName}`);
                    const localPath = await this.downloadFromCDN(file.fileName);
                    this.cachedFiles.push(localPath);
                } catch (error) {
                    this.log(`❌ Failed to download: ${file.fileName}`);
                }
            }
        }

        if (this.cachedFiles.length === 0) {
            this.log('❌ No files available to stream!');
            return;
        }

        if (!this.isInitialized) {
            this.isInitialized = true;
            this.log(`✅ Ready to stream! ${this.cachedFiles.length} file(s) available.`);
            this.cachedFiles.forEach((file, idx) => {
                const size = (fs.statSync(file).size / 1024 / 1024).toFixed(2);
                this.log(`   ${idx + 1}. ${path.basename(file)} (${size}MB)`);
            });
        }

        let nextFile;
        if (this.config.loopMode === 'random') {
            const randomIndex = Math.floor(Math.random() * this.cachedFiles.length);
            nextFile = this.cachedFiles[randomIndex];
        } else {
            nextFile = this.cachedFiles[this.currentIndex];
            this.currentIndex = (this.currentIndex + 1) % this.cachedFiles.length;
        }

        if (!fs.existsSync(nextFile)) {
            this.log(`❌ File not found: ${nextFile}`);
            setTimeout(() => this.getNextFile(), 5000);
            return;
        }

        this.streamFile(nextFile);
    }

    async start() {
        this.log(`🚀 Starting ${this.config.channelName}...`);
        this.log(`📺 YouTube RTMP: ${this.config.rtmpUrl}`);
        this.log(`🔑 Stream Key: ****${this.config.streamKey.slice(-4)}`);
        this.log(`📁 Cache Folder: ${this.config.cacheFolder}`);
        this.log(`⚡ MODE: COPY (0% CPU untuk video!)`);
        
        if (!fs.existsSync(this.config.cacheFolder)) {
            fs.mkdirSync(this.config.cacheFolder, { recursive: true });
        }

        this.startHealthCheck();
        this.getNextFile();
    }
}

// ============================================
// MAIN
// ============================================
console.log('='.repeat(60));
console.log('🎬 HEXA STREAMER - COPY MODE (0% CPU)');
console.log('='.repeat(60));
console.log(`📅 Started: ${new Date().toISOString()}`);
console.log(`📡 Active channels: ${activeChannels.length}`);
console.log(`⚡ Mode: VIDEO COPY (no re-encode)`);
console.log('='.repeat(60));
console.log('');

const streamers = [];
for (const channelConfig of activeChannels) {
    const streamer = new ChannelStreamer(channelConfig);
    streamers.push(streamer);
    streamer.start();
    console.log('');
}

async function gracefulShutdown(signal) {
    console.log(`\n👋 Shutting down... (${signal})`);
    for (const streamer of streamers) {
        if (streamer.healthCheckInterval) clearInterval(streamer.healthCheckInterval);
        if (streamer.currentFfmpegProcess) {
            streamer.currentFfmpegProcess.kill('SIGTERM');
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        await streamer.sendTelegramAlert(`⏹️ Stream <b>STOPPED</b>`);
    }
    process.exit(0);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

console.log(`✅ All ${activeChannels.length} channel(s) started. Press Ctrl+C to stop.`);
console.log('');