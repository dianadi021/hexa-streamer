// src/index.js - AUTO-RESTART EVERY 10 HOURS (100 DAYS READY)
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');
const { createWriteStream } = require('fs');
const { promisify } = require('util');
const pipeline = promisify(require('stream').pipeline);
const { stopProcess } = require('./stop-process');

let isShuttingDown = false;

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
                autoRestartInterval: parseInt(process.env[`${pattern.prefix}AUTO_RESTART_INTERVAL`]) || 10, // jam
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
                autoRestartInterval: parseInt(process.env.AUTO_RESTART_INTERVAL) || 10,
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
    console.log(`      🔄 Auto-restart: every ${channel.autoRestartInterval} hours`);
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
// STREAMING ENGINE WITH AUTO-RESTART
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
            autoRestartInterval: channelConfig.autoRestartInterval || 10,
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
        this.autoRestartTimer = null;
        this.cachedFiles = [];
        this.currentIndex = 0;
        this.isInitialized = false;
        this.broadcastId = null;
        this.restartCount = 0;
        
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
        this.startAutoRestart = this.startAutoRestart.bind(this);
        this.restartBroadcast = this.restartBroadcast.bind(this);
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
            
            // Get stream ID from stream key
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
            
            // Get broadcast
            const bcasts = await axios.get('https://www.googleapis.com/youtube/v3/liveBroadcasts', {
                params: { part: 'id,status,contentDetails,snippet', mine: 'true' },
                headers, 
                timeout: 15000
            });
            
            let broadcastStatus = null;
            let broadcastId = null;
            let broadcastTitle = null;
            for (const b of bcasts.data.items || []) {
                if (b.contentDetails && b.contentDetails.boundStreamId === streamId) {
                    broadcastStatus = b.status.lifeCycleStatus;
                    broadcastId = b.id;
                    broadcastTitle = b.snippet.title;
                    break;
                }
            }
            
            if (!broadcastStatus) {
                return 'no_broadcast';
            }
            
            // Store broadcast ID for auto-restart
            if (broadcastId) {
                this.broadcastId = broadcastId;
            }
            
            return {
                status: broadcastStatus,
                broadcastId: broadcastId,
                title: broadcastTitle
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
                    const statusEmoji = {
                        'live': '✅',
                        'testing': '🔵',
                        'ready': '⏳',
                        'complete': '⛔',
                        'revoked': '🚫'
                    }[currentStatus] || 'ℹ️';
                    
                    const statusText = {
                        'live': 'LIVE',
                        'testing': 'TESTING',
                        'ready': 'READY (belum live)',
                        'complete': 'BERAKHIR',
                        'revoked': 'DICABUT'
                    }[currentStatus] || currentStatus;
                    
                    let message = `${statusEmoji} Status Broadcast: <b>${statusText}</b>\n`;
                    message += `Broadcast ID: ${status.broadcastId || 'N/A'}`;
                    if (status.title) {
                        message += `\nJudul: ${status.title}`;
                    }
                    
                    // Auto-restart if broadcast ended
                    if (currentStatus === 'complete' || currentStatus === 'revoked') {
                        message += `\n📌 <b>Broadcast ended! Attempting auto-restart...</b>`;
                        await this.sendTelegramAlert(message, true);
                        await this.restartBroadcast();
                    } else if (currentStatus === 'live') {
                        if (this.streamStartTime) {
                            const duration = Math.floor((Date.now() - this.streamStartTime) / 1000);
                            const hours = Math.floor(duration / 3600);
                            const minutes = Math.floor((duration % 3600) / 60);
                            message += `\nDurasi: ${hours}h ${minutes}m`;
                        }
                        await this.sendTelegramAlert(message);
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
    // AUTO-RESTART BROADCAST (SETIAP 10 JAM)
    // ============================================
    
    startAutoRestart() {
        if (!this.youtubeApiEnabled) {
            this.log(`ℹ️ Auto-restart nonaktif (YouTube API tidak dikonfigurasi)`);
            return;
        }
        
        const intervalMs = this.config.autoRestartInterval * 60 * 60 * 1000;
        this.log(`🔄 Auto-restart akan jalan setiap ${this.config.autoRestartInterval} jam`);
        
        // Timer untuk auto-restart
        this.autoRestartTimer = setInterval(async () => {
            await this.restartBroadcast();
        }, intervalMs);
        
        // Also restart at specific times (every 10 hours)
        this.log(`📅 Auto-restart schedule: every ${this.config.autoRestartInterval} hours`);
    }

    async restartBroadcast() {
        if (!this.youtubeApiEnabled) {
            this.log(`❌ Cannot restart: YouTube API not configured`);
            return false;
        }
        
        try {
            this.restartCount++;
            this.log(`🔄 [Restart #${this.restartCount}] Starting broadcast restart...`);
            await this.sendTelegramAlert(
                `🔄 <b>AUTO-RESTART #${this.restartCount}</b>\n` +
                `⏰ Broadcast akan di-restart (mencegah limit 12 jam)`
            );
            
            const token = await this.getYouTubeAccessToken();
            if (!token) {
                this.log(`❌ Failed to get access token`);
                return false;
            }
            
            const headers = { Authorization: `Bearer ${token}` };
            
            // Get current broadcast
            const bcasts = await axios.get('https://www.googleapis.com/youtube/v3/liveBroadcasts', {
                params: { part: 'id,status,contentDetails', mine: 'true' },
                headers, timeout: 15000
            });
            
            let broadcastId = null;
            for (const b of bcasts.data.items || []) {
                if (b.contentDetails && b.contentDetails.boundStreamId) {
                    broadcastId = b.id;
                    break;
                }
            }
            
            // If no broadcast found, create new one
            if (!broadcastId) {
                this.log(`📝 No broadcast found, creating new one...`);
                
                const created = await axios.post(
                    'https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails',
                    {
                        snippet: {
                            title: `${this.config.channelName} Live Stream - ${new Date().toISOString().slice(0, 10)}`,
                            scheduledStartTime: new Date(Date.now() + 60000).toISOString()
                        },
                        status: {
                            privacyStatus: 'public',
                            selfDeclaredMadeForKids: false
                        },
                        contentDetails: {
                            enableAutoStart: true,
                            enableAutoStop: true
                        }
                    },
                    { headers, timeout: 15000 }
                );
                broadcastId = created.data.id;
                this.log(`✅ New broadcast created: ${broadcastId}`);
                
                // Bind to stream
                const streams = await axios.get('https://www.googleapis.com/youtube/v3/liveStreams', {
                    params: { part: 'cdn,id', mine: 'true' },
                    headers, timeout: 15000
                });
                
                let streamId = null;
                for (const s of streams.data.items || []) {
                    if (s.cdn && s.cdn.ingestionInfo && s.cdn.ingestionInfo.streamName === this.config.streamKey) {
                        streamId = s.id;
                        break;
                    }
                }
                
                if (streamId) {
                    await axios.post(
                        'https://www.googleapis.com/youtube/v3/liveBroadcasts/bind',
                        null,
                        {
                            params: { id: broadcastId, streamId: streamId, part: 'snippet,status' },
                            headers, timeout: 15000
                        }
                    );
                    this.log(`✅ Broadcast bound to stream`);
                }
            }
            
            // Transition to live
            if (broadcastId) {
                this.log(`🚀 Starting broadcast ${broadcastId}...`);
                await axios.post(
                    'https://www.googleapis.com/youtube/v3/liveBroadcasts/transition',
                    null,
                    {
                        params: { id: broadcastId, broadcastStatus: 'live', part: 'status' },
                        headers, timeout: 15000
                    }
                );
                this.log(`✅ Broadcast restarted successfully!`);
                this.broadcastId = broadcastId;
                this.streamStartTime = Date.now();
                
                await this.sendTelegramAlert(
                    `✅ <b>BROADCAST RESTARTED</b>\n` +
                    `📺 Broadcast ID: ${broadcastId}\n` +
                    `🔄 Restart #${this.restartCount}\n` +
                    `📅 Next restart in ${this.config.autoRestartInterval} hours`
                );
                
                return true;
            }
            
            return false;
            
        } catch (error) {
            this.log(`❌ Auto-restart failed: ${error.message}`);
            if (error.response?.data) {
                this.log(`   Detail: ${JSON.stringify(error.response.data)}`);
            }
            await this.sendTelegramAlert(
                `❌ <b>AUTO-RESTART FAILED</b>\n` +
                `Error: ${error.message}\n` +
                `🔄 Akan coba lagi dalam 5 menit...`,
                true
            );
            return false;
        }
    }

    // ============================================
    // BUILD FFMPEG ARGS
    // ============================================
    
    buildFfmpegArgs(filePath, outputUrl) {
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
        this.log(`📤 Output: ${this.config.rtmpUrl}/****${this.config.streamKey.slice(-4)}`);

        const ffmpegArgs = this.buildFfmpegArgs(filePath, outputUrl);
        this.log(`🎥 FFmpeg started`);

        if (isShuttingDown) return;
        this.currentFfmpegProcess = spawn('ffmpeg', ffmpegArgs);
        let firstFrameSeen = false;
        let lastFrameLog = 0;
        let reconnectNotified = false;

        this.currentFfmpegProcess.stderr.on('data', (data) => {
            const msg = data.toString();
            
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
                                `⚡ COPY MODE (0% CPU!)\n` +
                                `🔄 Auto-restart setiap ${this.config.autoRestartInterval} jam`
                            );
                            this.isFirstStart = false;
                            
                            // Start auto-restart after first frame
                            this.startAutoRestart();
                        }
                    }

                    if (frame - lastFrameLog >= 100) {
                        lastFrameLog = frame;
                        const speedMatch = msg.match(/speed=\s*([\d.]+)x/);
                        const speed = speedMatch ? speedMatch[1] : '?';
                        this.log(`📊 Frame: ${frame} | Speed: ${speed}x`);
                    }
                }
            } else if (msg.includes('error') || msg.includes('failed')) {
                if (msg.includes('Connection') || msg.includes('timeout')) {
                    this.log(`⚠️ FFmpeg: ${msg.trim()}`);
                }
            }
        });

        this.currentFfmpegProcess.on('close', async (code) => {
            this.currentFfmpegProcess = null;
            if (isShuttingDown) return;
            
            if (code === 0) {
                this.log('✅ Stream finished successfully');
                this.log('🔄 Restarting stream...');
                this.disconnectTimestamp = null;
                setTimeout(() => this.getNextFile(), 2000);
            } else {
                this.log(`❌ FFmpeg exited with code ${code}`);
                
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
                        `🔄 Mencoba reconnect dalam 5 detik...`,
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
        this.log(`⚡ MODE: COPY (0% CPU!)`);
        this.log(`🔄 Auto-restart: Every ${this.config.autoRestartInterval} hours`);
        this.log(`📅 Target: 100 DAYS LIVE!`);
        
        if (!fs.existsSync(this.config.cacheFolder)) {
            fs.mkdirSync(this.config.cacheFolder, { recursive: true });
        }

        // Check if broadcast is already live
        if (this.youtubeApiEnabled) {
            this.log(`🔍 Checking current broadcast status...`);
            const status = await this.checkStreamStatus();
            if (status && typeof status === 'object') {
                if (status.status === 'live') {
                    this.log(`✅ Broadcast is already LIVE!`);
                } else if (status.status === 'complete') {
                    this.log(`🔄 Broadcast ended, will restart...`);
                }
            }
        }

        this.startHealthCheck();
        this.getNextFile();
    }
}

// ============================================
// MAIN
// ============================================
console.log('='.repeat(60));
console.log('🎬 HEXA STREAMER - 100 DAYS READY');
console.log('='.repeat(60));
console.log(`📅 Started: ${new Date().toISOString()}`);
console.log(`📡 Active channels: ${activeChannels.length}`);
console.log(`⚡ Mode: VIDEO COPY (0% CPU)`);
console.log(`🔄 Auto-restart: Every 10 hours (prevents 12h limit)`);
console.log(`🎯 Target: 100 DAYS LIVE!`);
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
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\n👋 Shutting down... (${signal})`);
    await Promise.all(streamers.map(async (streamer) => {
        if (streamer.healthCheckInterval) clearInterval(streamer.healthCheckInterval);
        if (streamer.autoRestartTimer) clearInterval(streamer.autoRestartTimer);
        if (streamer.currentFfmpegProcess) await stopProcess(streamer.currentFfmpegProcess);
        await streamer.sendTelegramAlert(`⏹️ Stream <b>STOPPED</b>`);
    }));
    process.exit(0);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

console.log(`✅ All ${activeChannels.length} channel(s) started. Press Ctrl+C to stop.`);
console.log('');