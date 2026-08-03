// src/index.js - Single entry point for all channels
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');
const { createWriteStream } = require('fs');
const { promisify } = require('util');
const pipeline = promisify(require('stream').pipeline);

// ============================================
// KONFIGURASI DARI ENVIRONMENT
// (Semua variabel ini sudah ada di .env kamu, tidak ada yang wajib ditambah.
//  Ada beberapa variabel BARU yang OPSIONAL dengan default aman di bawah,
//  jadi kalau tidak kamu set, perilaku default tetap jalan.)
// ============================================
const config = {
  channelName: process.env.CHANNEL_NAME || 'channel1',
  rtmpUrl: process.env.YOUTUBE_RTMP_URL || 'rtmp://a.rtmp.youtube.com/live2',
  streamKey: process.env.YOUTUBE_STREAM_KEY,
  r2PublicUrl: process.env.CHANNEL_R2_URL,
  mediaFiles: process.env.MEDIA_FILES || '',
  loopMode: process.env.LOOP_MODE || 'random',
  bitrate: process.env.BITRATE || '2000k',
  resolution: process.env.RESOLUTION || '1280x720',
  fps: parseInt(process.env.FPS) || 30,
  cacheFolder: process.env.CACHE_FOLDER || './cache/channel1',
  cacheExpiry: parseInt(process.env.CACHE_EXPIRY) || 86400000, // 24 jam
  minFileSize: parseInt(process.env.MIN_FILE_SIZE) || 1024 * 1024, // 1MB minimum

  // ---- BARU (opsional, ada default, tidak wajib diisi di .env) ----
  // Kalau file sumber sudah cocok (codec h264 + resolusi + fps sama),
  // FFmpeg tidak akan re-encode sama sekali -> hemat CPU drastis.
  smartCopy: (process.env.SMART_COPY || 'true') === 'true',
  // Preset dipakai HANYA kalau smart copy tidak bisa dipakai (source beda spek).
  ffmpegPreset: process.env.FFMPEG_PRESET || 'ultrafast',
  // Batasi thread FFmpeg supaya 2 channel tidak rebutan semua core.
  ffmpegThreads: process.env.FFMPEG_THREADS || '1',

  // ---- Telegram Alert (opsional) ----
  // Kalau kedua variabel ini diisi, script akan kirim notifikasi Telegram
  // tiap kali FFmpeg disconnect & reconnect. Kalau tidak diisi, alert
  // otomatis nonaktif (tidak error, cuma di-skip).
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
  // Kalau reconnect makan waktu lebih lama dari ini (ms), alert dikasih
  // level "warning" karena ini kandidat kuat broadcast YouTube ke-end.
  reconnectAlertThresholdMs: parseInt(process.env.RECONNECT_ALERT_THRESHOLD_MS) || 15000,

  // ---- Auto-Revive (YouTube Data API) ----
  // Kalau broadcast YouTube sudah ke-end, reconnect RTMP biasa tidak akan
  // pernah berhasil (stream key ditolak). Opsi ini memakai OAuth credentials
  // (sudah ada di .env) untuk menghidupkan ulang broadcast via API, jadi
  // tidak perlu lagi buka YouTube Studio saat stream putus.
  youtubeClientId: process.env.YOUTUBE_CLIENT_ID || '',
  youtubeClientSecret: process.env.YOUTUBE_CLIENT_SECRET || '',
  youtubeRefreshToken: process.env.YOUTUBE_REFRESH_TOKEN || '',
  autoRevive: (process.env.AUTO_REVIVE || 'true') === 'true',
  reviveTitle: process.env.REVIVE_TITLE || `${process.env.CHANNEL_NAME || 'Hexa'} Live Stream`,
  // Berapa kali reconnect RTMP gagal sebelum auto-revive dipanggil.
  reviveAfterFailures: parseInt(process.env.REVIVE_AFTER_FAILURES) || 2,
  // Timeout socket ffmpeg (ms). Kalau koneksi ke YouTube diam/hang (sering
  // terjadi tiap 3-6 jam), ffmpeg abort sendiri dan retry beneran terpicu.
  ffmpegTimeout: parseInt(process.env.FFMPEG_TIMEOUT_MS) || 15000,
};

const telegramEnabled = !!(config.telegramBotToken && config.telegramChatId);

// ============================================
// LOGGING
// ============================================
const log = (msg) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${config.channelName}] ${msg}`);
};

// ============================================
// VALIDASI KONFIGURASI
// ============================================
log(`🚀 ${config.channelName} Streamer Starting...`);
log(`📺 YouTube RTMP: ${config.rtmpUrl}`);
log(`🌐 R2 URL: ${config.r2PublicUrl}`);
log(`📁 Cache Folder: ${config.cacheFolder}`);
log(`⚙️ Smart Copy: ${config.smartCopy ? 'ON (hemat CPU jika file cocok)' : 'OFF'}`);
log(`📲 Telegram Alert: ${telegramEnabled ? 'ON' : 'OFF (isi TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID di .env untuk aktifkan)'}`);

if (!config.streamKey) {
  log(`❌ YOUTUBE_STREAM_KEY is required!`);
  process.exit(1);
}

if (!config.r2PublicUrl) {
  log(`❌ CHANNEL_R2_URL is required!`);
  process.exit(1);
}

if (!config.mediaFiles) {
  log(`❌ MEDIA_FILES is required!`);
  process.exit(1);
}

const mediaFiles = config.mediaFiles.split(',').map(f => f.trim()).filter(f => f);
if (mediaFiles.length === 0) {
  log(`❌ No media files specified!`);
  process.exit(1);
}

log(`📋 Media Files: ${mediaFiles.length} files`);
mediaFiles.forEach(f => log(`   - ${f}`));

// Log auto-revive status
if (config.autoRevive) {
  if (config.youtubeClientId && config.youtubeClientSecret && config.youtubeRefreshToken) {
    log(`🔄 Auto-revive: AKTIF (credentials OAuth lengkap)`);
  } else {
    log(`⚠️ Auto-revive: NONAKTIF (OAuth credentials tidak lengkap, tambah YOUTUBE_CLIENT_ID/SECRET/REFRESH_TOKEN di .env)`);
  }
} else {
  log(`⚠️ Auto-revive: NONAKTIF (set AUTO_REVIVE=true di .env untuk aktifkan)`);
}

// ============================================
// CACHE CHECK FUNCTIONS
// ============================================
function checkFileInCache(fileName) {
  const filePath = path.join(config.cacheFolder, fileName);

  if (!fs.existsSync(filePath)) {
    return { exists: false, reason: 'File not found' };
  }

  const stats = fs.statSync(filePath);
  if (stats.size < config.minFileSize) {
    return { exists: false, reason: `File too small (${stats.size} bytes)` };
  }

  const age = Date.now() - stats.mtimeMs;
  if (age > config.cacheExpiry) {
    return { exists: false, reason: `Cache expired (${(age / 3600000).toFixed(1)} hours old)` };
  }

  return {
    exists: true,
    size: stats.size,
    sizeMB: (stats.size / 1024 / 1024).toFixed(2),
    age: (age / 3600000).toFixed(1)
  };
}

function getAllCachedFiles() {
  const cached = [];
  for (const file of mediaFiles) {
    const result = checkFileInCache(file);
    if (result.exists) {
      cached.push({
        fileName: file,
        filePath: path.join(config.cacheFolder, file),
        size: result.size,
        sizeMB: result.sizeMB
      });
    }
  }
  return cached;
}

// ============================================
// DOWNLOAD FUNCTION (Hanya jika file tidak ada)
// ============================================
async function downloadFromCDN(fileName) {
  const filePath = path.join(config.cacheFolder, fileName);
  const fileDir = path.dirname(filePath);

  if (!fs.existsSync(fileDir)) {
    fs.mkdirSync(fileDir, { recursive: true });
    log(`📁 Created folder: ${fileDir}`);
  }

  const cacheCheck = checkFileInCache(fileName);
  if (cacheCheck.exists) {
    log(`✅ File already in cache: ${fileName} (${cacheCheck.sizeMB}MB, ${cacheCheck.age}h old)`);
    return filePath;
  }

  const fileUrl = `${config.r2PublicUrl}/${fileName}`;
  log(`⬇️ Downloading from R2: ${fileUrl}`);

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
      log(`📦 File size: ${(totalSize / 1024 / 1024).toFixed(2)}MB`);
    }

    const writer = createWriteStream(filePath);
    let downloaded = 0;

    response.data.on('data', (chunk) => {
      downloaded += chunk.length;
      if (downloaded % (10 * 1024 * 1024) < chunk.length) {
        const percent = totalSize > 0 ? (downloaded / totalSize * 100).toFixed(1) : '?';
        log(`📥 Download progress: ${(downloaded / 1024 / 1024).toFixed(2)}MB / ${(totalSize / 1024 / 1024).toFixed(2)}MB (${percent}%)`);
      }
    });

    await pipeline(response.data, writer);

    const stats = fs.statSync(filePath);
    if (stats.size < config.minFileSize) {
      throw new Error(`Downloaded file too small (${stats.size} bytes)`);
    }

    log(`✅ Downloaded to cache: ${fileName} (${(stats.size / 1024 / 1024).toFixed(2)}MB)`);
    return filePath;
  } catch (error) {
    log(`❌ Download failed: ${error.message}`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      log(`🗑️ Removed incomplete file: ${fileName}`);
    }
    throw error;
  }
}

// ============================================
// TELEGRAM ALERT
// ============================================
// Menandai kapan FFmpeg terakhir kali disconnect (null = sedang lancar).
// Dipakai untuk menghitung berapa lama reconnect memakan waktu.
let disconnectTimestamp = null;
// Supaya tidak kirim alert di percobaan start pertama kali (bukan disconnect).
let isFirstStart = true;

async function sendTelegramAlert(message) {
  if (!telegramEnabled) return;
  try {
    await axios.post(
      `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`,
      {
        chat_id: config.telegramChatId,
        text: message,
        parse_mode: 'HTML'
      },
      { timeout: 10000 }
    );
  } catch (error) {
    // Gagal kirim alert tidak boleh sampai menghentikan streaming,
    // jadi cukup dicatat di log saja.
    log(`⚠️ Gagal kirim Telegram alert: ${error.message}`);
  }
}

// ============================================
// AUTO-REVIVE (YouTube Data API)
// ============================================
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let consecutiveFailures = 0;

async function getYouTubeAccessToken() {
  if (!config.youtubeClientId || !config.youtubeClientSecret || !config.youtubeRefreshToken) {
    throw new Error('OAuth credentials missing');
  }
  const params = new URLSearchParams({
    client_id: config.youtubeClientId,
    client_secret: config.youtubeClientSecret,
    refresh_token: config.youtubeRefreshToken,
    grant_type: 'refresh_token'
  });
  const res = await axios.post('https://oauth2.googleapis.com/token', params, { timeout: 15000 });
  return res.data.access_token;
}

async function ensureBroadcastLive() {
  if (!config.autoRevive) return false;
  try {
    const token = await getYouTubeAccessToken();
    const headers = { Authorization: `Bearer ${token}` };

    // Cari liveStream yang pakai stream key ini
    const streams = await axios.get('https://www.googleapis.com/youtube/v3/liveStreams', {
      params: { part: 'cdn,id', mine: 'true' },
      headers, timeout: 15000
    });
    let streamId = null;
    for (const s of streams.data.items || []) {
      if (s.cdn && s.cdn.ingestionInfo && s.cdn.ingestionInfo.streamName === config.streamKey) {
        streamId = s.id; break;
      }
    }
    if (!streamId) {
      log('⚠️ Auto-revive: stream key tidak ditemukan di akun YouTube (tidak bisa auto-create stream key)');
      return false;
    }

    // Cari broadcast yang terikat ke streamId ini
    const bcasts = await axios.get('https://www.googleapis.com/youtube/v3/liveBroadcasts', {
      params: { part: 'id,status,contentDetails', mine: 'true' },
      headers, timeout: 15000
    });
    let broadcast = null;
    for (const b of bcasts.data.items || []) {
      if (b.contentDetails && b.contentDetails.boundStreamId === streamId) {
        broadcast = b; break;
      }
    }

    // Kalau broadcast masih live/testing, cukup reconnect RTMP
    if (broadcast && (broadcast.status.lifeCycleStatus === 'live' || broadcast.status.lifeCycleStatus === 'testing')) {
      log('✅ Broadcast masih live/testing, reconnect RTMP saja');
      return true;
    }

    let broadcastId;
    if (broadcast && broadcast.status.lifeCycleStatus === 'ready') {
      // Sudah ada scheduled, tinggal transition ke live
      broadcastId = broadcast.id;
    } else {
      // Broadcast completed/tidak ada -> delete lama (kalau ada) + buat baru
      if (broadcast) {
        log(`🗑️ Menghapus broadcast lama (${broadcast.id}, status: ${broadcast.status.lifeCycleStatus})`);
        await axios.delete('https://www.googleapis.com/youtube/v3/liveBroadcasts', {
          params: { id: broadcast.id }, headers, timeout: 15000
        });
      }
      const created = await axios.post('https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails', {
        snippet: {
          title: config.reviveTitle,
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
      }, { headers, timeout: 15000 });
      broadcastId = created.data.id;

      // Bind ke stream
      await axios.post('https://www.googleapis.com/youtube/v3/liveBroadcasts/bind', null, {
        params: { id: broadcastId, streamId, part: 'snippet,status' },
        headers, timeout: 15000
      });
    }

    // Transition ke live
    await axios.post('https://www.googleapis.com/youtube/v3/liveBroadcasts/transition', null, {
      params: { id: broadcastId, broadcastStatus: 'live', part: 'status' },
      headers, timeout: 15000
    });
    log(`✅ Broadcast ${broadcastId} dihidupkan ulang via API`);
    return true;
  } catch (e) {
    log(`❌ Auto-revive gagal: ${e.message}`);
    return false;
  }
}

// ============================================
// PROBE FILE (cek codec/resolusi/fps asli file)
// Dipakai untuk memutuskan apakah bisa "-c copy" (hemat CPU total)
// atau harus re-encode.
// ============================================
function probeFile(filePath) {
  return new Promise((resolve) => {
    const args = [
      '-v', 'error',
      '-print_format', 'json',
      '-show_streams',
      filePath
    ];
    const ffprobe = spawn('ffprobe', args);
    let out = '';
    ffprobe.stdout.on('data', (d) => { out += d.toString(); });
    ffprobe.on('close', () => {
      try {
        const data = JSON.parse(out);
        const video = (data.streams || []).find(s => s.codec_type === 'video');
        const audio = (data.streams || []).find(s => s.codec_type === 'audio');
        resolve({ video, audio });
      } catch (e) {
        resolve(null); // gagal probe -> nanti fallback ke encode penuh
      }
    });
    ffprobe.on('error', () => resolve(null));
  });
}

function parseFpsFraction(str) {
  if (!str) return null;
  const [n, d] = str.split('/').map(Number);
  if (!d) return n;
  return n / d;
}

// Tentukan mode: 'copy' (paling ringan), 'copy-video-only',
// 'copy-audio-only', atau 'encode' (paling berat, fallback)
async function decideFfmpegMode(filePath) {
  if (!config.smartCopy) return 'encode';

  const probe = await probeFile(filePath);
  if (!probe || !probe.video) {
    log(`⚠️ Probe gagal/tidak ada video stream, fallback ke encode.`);
    return 'encode';
  }

  const [targetW, targetH] = config.resolution.split('x').map(Number);
  const videoMatches =
    probe.video.codec_name === 'h264' &&
    probe.video.width === targetW &&
    probe.video.height === targetH &&
    Math.round(parseFpsFraction(probe.video.r_frame_rate)) === config.fps;

  const audioMatches =
    !!probe.audio &&
    probe.audio.codec_name === 'aac' &&
    probe.audio.sample_rate === '44100' &&
    probe.audio.channels === 2;

  if (videoMatches && audioMatches) return 'copy';
  if (videoMatches && !audioMatches) return 'copy-video-only';
  if (!videoMatches && audioMatches) return 'copy-audio-only';
  return 'encode';
}

function buildFfmpegArgs(filePath, mode, outputUrl) {
  const base = ['-re', '-stream_loop', '-1', '-i', filePath];

  if (mode === 'copy') {
    // Paling ringan: tidak ada encoding sama sekali, cuma remux ke FLV.
    return [...base, '-c', 'copy', '-f', 'flv', outputUrl];
  }

  if (mode === 'copy-video-only') {
    return [
      ...base,
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
      '-f', 'flv', outputUrl
    ];
  }

  if (mode === 'copy-audio-only') {
    return [
      ...base,
      '-c:v', 'libx264',
      '-preset', config.ffmpegPreset,
      '-threads', config.ffmpegThreads,
      '-b:v', config.bitrate,
      '-maxrate', config.bitrate,
      '-bufsize', config.bitrate,
      '-s', config.resolution,
      '-r', String(config.fps),
      '-g', String(config.fps * 2),
      '-c:a', 'copy',
      '-f', 'flv', outputUrl
    ];
  }

  // mode === 'encode' -> paling berat, tapi sudah dituning lebih ringan
  // dibanding sebelumnya (preset ultrafast, tanpa tune zerolatency,
  // threads dibatasi supaya tidak rebutan CPU antar channel).
  return [
    ...base,
    '-c:v', 'libx264',
    '-preset', config.ffmpegPreset,
    '-threads', config.ffmpegThreads,
    '-b:v', config.bitrate,
    '-maxrate', config.bitrate,
    '-bufsize', config.bitrate,
    '-s', config.resolution,
    '-r', String(config.fps),
    '-g', String(config.fps * 2),
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2',
    '-rw_timeout', `${config.ffmpegTimeout}`, // timeout socket write (ms)
    '-f', 'flv', outputUrl
  ];
}

// ============================================
// STREAM FUNCTION
// ============================================
async function streamFile(filePath) {
  const fileName = path.basename(filePath);
  const outputUrl = `${config.rtmpUrl}/${config.streamKey}`;

  const mode = await decideFfmpegMode(filePath);
  const modeLabel = {
    'copy': '🟢 stream-copy penuh (hampir 0% CPU)',
    'copy-video-only': '🟡 video di-copy, audio di-encode ringan',
    'copy-audio-only': '🟠 video di-encode, audio di-copy',
    'encode': '🔴 full encode (fallback, file tidak cocok target)'
  }[mode];

  log(`🎬 Streaming: ${fileName}`);
  log(`📤 Output: ${outputUrl}`);
  log(`⚙️ Mode: ${modeLabel}`);

  const ffmpegArgs = buildFfmpegArgs(filePath, mode, outputUrl);
  log(`🎥 FFmpeg started`);

  const ffmpeg = spawn('ffmpeg', ffmpegArgs);
  let firstFrameSeen = false;

  ffmpeg.stderr.on('data', (data) => {
    const msg = data.toString();
    if (msg.includes('frame=')) {
      const match = msg.match(/frame=\s*(\d+)/);
      if (match) {
        const frame = parseInt(match[1]);

        // Frame pertama muncul setelah proses ini berhasil connect ke RTMP.
        // Kalau sebelumnya sempat disconnect, ini saatnya hitung & lapor durasinya.
        if (!firstFrameSeen) {
          firstFrameSeen = true;
          if (disconnectTimestamp !== null) {
            const downtimeMs = Date.now() - disconnectTimestamp;
            const downtimeSec = (downtimeMs / 1000).toFixed(1);
            if (downtimeMs > config.reconnectAlertThresholdMs) {
              sendTelegramAlert(
                `🔴 <b>${config.channelName}</b>: Reconnect ke YouTube makan waktu <b>${downtimeSec} detik</b> ` +
                `(lebih dari batas ${config.reconnectAlertThresholdMs / 1000}s). ` +
                `Kemungkinan broadcast YouTube sudah <b>ended</b> di sisi mereka — cek channel sekarang, mungkin perlu restart manual.`
              );
            } else {
              sendTelegramAlert(
                `✅ <b>${config.channelName}</b>: Reconnect berhasil setelah ${downtimeSec} detik.`
              );
            }
            disconnectTimestamp = null;
          }
        }

        if (frame % 120 === 0) {
          const bitrateMatch = msg.match(/bitrate=\s*([\d.]+)kbits\/s/);
          const bitrate = bitrateMatch ? bitrateMatch[1] : '?';
          const speedMatch = msg.match(/speed=\s*([\d.]+)x/);
          const speed = speedMatch ? speedMatch[1] : '?';
          log(`📊 Frame: ${frame} | Bitrate: ${bitrate}kbps | Speed: ${speed}x`);
        }
      }
    } else if (msg.includes('Error') || msg.includes('error')) {
      log(`❌ FFmpeg: ${msg.trim()}`);
    }
  });

  ffmpeg.on('close', async (code) => {
    if (code === 0) {
      log('✅ Stream finished successfully');
      log('🔄 Restarting stream...');
      setTimeout(() => getNextFile(), 2000);
    } else {
      log(`❌ FFmpeg exited with code ${code}`);
      
      // Catat waktu disconnect (kecuali ini start pertama kali, bukan disconnect beneran)
      if (!isFirstStart) {
        disconnectTimestamp = Date.now();
        sendTelegramAlert(
          `⚠️ <b>${config.channelName}</b>: FFmpeg terputus (exit code ${code}). Mencoba reconnect...`
        );
      }
      isFirstStart = false;

      // Increment failure counter
      consecutiveFailures++;
      log(`🔁 Reconnect attempt ${consecutiveFailures}/${config.reviveAfterFailures}...`);

      // Kalau gagal melebihi batas, coba auto-revive broadcast via API
      if (config.autoRevive && consecutiveFailures >= config.reviveAfterFailures) {
        log(`🚀 Auto-revive: mencoba hidupkan ulang broadcast via YouTube API...`);
        const revived = await ensureBroadcastLive();
        if (revived) {
          sendTelegramAlert(`✅ <b>${config.channelName}</b>: Broadcast berhasil dihidupkan ulang via API. Reconnect akan segera dilanjutkan.`);
        } else {
          sendTelegramAlert(`❌ <b>${config.channelName}</b>: Auto-revive gagal. Masih mencoba reconnect RTMP biasa...`);
        }
        consecutiveFailures = 0; // Reset setelah revive
      }

      // Tunggu 5 detik baru coba lagi
      setTimeout(() => streamFile(filePath), 5000);
    }
  });

  ffmpeg.on('error', async (err) => {
    log(`❌ Process error: ${err.message}`);
    if (err.message.includes('spawn ffmpeg ENOENT')) {
      log('📝 FFmpeg not found! Please install FFmpeg');
    }
    disconnectTimestamp = Date.now();
    sendTelegramAlert(
      `🔴 <b>${config.channelName}</b>: FFmpeg process error: ${err.message}`
    );
    isFirstStart = false;

    // Increment failure counter for spawn errors too
    consecutiveFailures++;
    log(`🔁 Reconnect attempt ${consecutiveFailures}/${config.reviveAfterFailures}...`);

    // Auto-revive on spawn errors as well
    if (config.autoRevive && consecutiveFailures >= config.reviveAfterFailures) {
      log(`🚀 Auto-revive: mencoba hidupkan ulang broadcast via YouTube API...`);
      const revived = await ensureBroadcastLive();
      if (revived) {
        sendTelegramAlert(`✅ <b>${config.channelName}</b>: Broadcast berhasil dihidupkan ulang via API. Reconnect akan segera dilanjutkan.`);
      } else {
        sendTelegramAlert(`❌ <b>${config.channelName}</b>: Auto-revive gagal. Masih mencoba reconnect RTMP biasa...`);
      }
      consecutiveFailures = 0; // Reset setelah revive
    }

    setTimeout(() => streamFile(filePath), 10000);
  });

  return ffmpeg;
}

// ============================================
// GET NEXT FILE (Dengan Cache Check)
// ============================================
let cachedFiles = [];
let currentIndex = 0;
let isInitialized = false;

async function getNextFile() {
  if (!isInitialized) {
    log(`🔍 Checking cache for existing files...`);

    const existingFiles = getAllCachedFiles();

    if (existingFiles.length === mediaFiles.length) {
      log(`✅ All ${existingFiles.length} files already in cache! Skipping download.`);
      cachedFiles = existingFiles.map(f => f.filePath);
    } else {
      const missingCount = mediaFiles.length - existingFiles.length;
      log(`📥 ${existingFiles.length}/${mediaFiles.length} files in cache. Need to download ${missingCount} file(s).`);

      cachedFiles = existingFiles.map(f => f.filePath);

      for (const file of mediaFiles) {
        // PENTING: pakai checkFileInCache (cek ada + ukuran valid + belum expired),
        // BUKAN fs.existsSync mentah. Kalau cuma cek existsSync, file yang korup/
        // 0 byte (sisa download gagal sebelumnya) dianggap "sudah ada" dan malah
        // di-skip, padahal harusnya di-download ulang. Ini yang kemarin bikin
        // channel2 stuck di "No files available to stream" tanpa ada log download
        // sama sekali.
        const check = checkFileInCache(file);
        if (!check.exists) {
          try {
            const localPath = await downloadFromCDN(file);
            cachedFiles.push(localPath);
          } catch (error) {
            log(`❌ Failed to download: ${file}`);
          }
        }
      }
    }

    if (cachedFiles.length === 0) {
      log('❌ No files available to stream');
      return;
    }

    isInitialized = true;
    log(`✅ Ready to stream! ${cachedFiles.length} file(s) available.`);
  }

  let nextFile;
  if (config.loopMode === 'random') {
    const randomIndex = Math.floor(Math.random() * cachedFiles.length);
    nextFile = cachedFiles[randomIndex];
    log(`🎲 Random: ${path.basename(nextFile)}`);
  } else if (config.loopMode === 'sequential') {
    nextFile = cachedFiles[currentIndex];
    log(`➡️ Sequential: ${path.basename(nextFile)} (${currentIndex + 1}/${cachedFiles.length})`);
    currentIndex = (currentIndex + 1) % cachedFiles.length;
  } else {
    nextFile = cachedFiles[0];
  }

  if (!fs.existsSync(nextFile)) {
    log(`❌ File not found: ${nextFile}. Re-downloading...`);
    const fileName = path.basename(nextFile);
    try {
      nextFile = await downloadFromCDN(fileName);
      const index = cachedFiles.indexOf(nextFile);
      if (index !== -1) {
        cachedFiles[index] = nextFile;
      }
    } catch (error) {
      log(`❌ Failed to re-download: ${fileName}`);
      setTimeout(() => getNextFile(), 5000);
      return;
    }
  }

  streamFile(nextFile);

  // Log auto-revive status
  if (config.autoRevive) {
    if (config.youtubeClientId && config.youtubeClientSecret && config.youtubeRefreshToken) {
      log(`🔄 Auto-revive: AKTIF (credentials OAuth lengkap)`);
    } else {
      log(`⚠️ Auto-revive: NONAKTIF (OAuth credentials tidak lengkap, tambah YOUTUBE_CLIENT_ID/SECRET/REFRESH_TOKEN di .env)`);
    }
  } else {
    log(`⚠️ Auto-revive: NONAKTIF (set AUTO_REVIVE=true di .env untuk aktifkan)`);
  }
}

// ============================================
// MAIN
// ============================================
if (!fs.existsSync(config.cacheFolder)) {
  fs.mkdirSync(config.cacheFolder, { recursive: true });
  log(`📁 Created cache folder: ${config.cacheFolder}`);
}

getNextFile();

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
process.on('SIGINT', () => {
  log(`👋 Shutting down ${config.channelName}...`);
  process.exit(0);
});

process.on('SIGTERM', () => {
  log(`👋 Shutting down ${config.channelName}...`);
  process.exit(0);
});

log(`✅ ${config.channelName} Streamer started. Press Ctrl+C to stop.`);