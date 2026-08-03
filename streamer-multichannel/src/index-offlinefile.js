const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// ============================================
// KONFIGURASI DARI ENVIRONMENT
// ============================================
const config = {
  // Channel name (untuk identifikasi)
  channelName: process.env.CHANNEL_NAME || 'channel1',
  
  // YouTube RTMP
  rtmpUrl: process.env.YOUTUBE_RTMP_URL || 'rtmp://a.rtmp.youtube.com/live2',
  streamKey: process.env.YOUTUBE_STREAM_KEY,
  
  // Media Folder (per channel)
  mediaFolder: process.env.MEDIA_FOLDER || './media/channel1',
  
  // Stream Settings
  loopMode: process.env.LOOP_MODE || 'random',
  bitrate: process.env.BITRATE || '2000k',
  resolution: process.env.RESOLUTION || '1280x720',
  fps: process.env.FPS || 30,
};

// ============================================
// LOGGING (dengan channel name)
// ============================================
const log = (msg) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${config.channelName}] ${msg}`);
};

// ============================================
// CEK KONFIGURASI
// ============================================
log(`🚀 ${config.channelName} Streamer Starting...`);
log(`📺 YouTube RTMP: ${config.rtmpUrl}`);
log(`📁 Media Folder: ${config.mediaFolder}`);

if (!config.streamKey) {
  log(`❌ YOUTUBE_STREAM_KEY is required for ${config.channelName}!`);
  log('📝 Set it in .env file or environment variable');
  process.exit(1);
}

// ============================================
// SCAN MEDIA FOLDER
// ============================================
function scanMediaFolder() {
  const folder = config.mediaFolder;
  
  if (!fs.existsSync(folder)) {
    log(`📁 Creating media folder: ${folder}`);
    fs.mkdirSync(folder, { recursive: true });
    log('⚠️ No media files found. Please add MP4 files to:', folder);
    return [];
  }

  const files = fs.readdirSync(folder);
  const mediaFiles = files.filter(f => 
    /\.(mp4|mkv|avi|mov|flv|webm|mp3|wav)$/i.test(f)
  );

  if (mediaFiles.length === 0) {
    log(`⚠️ No media files found in: ${folder}`);
    log(`📝 Please add MP4 files to the folder`);
    return [];
  }

  log(`📋 Found ${mediaFiles.length} media files:`);
  mediaFiles.forEach(f => log(`   - ${f}`));
  
  return mediaFiles;
}

// ============================================
// STREAM FUNCTION
// ============================================
function streamFile(filePath) {
  const outputUrl = `${config.rtmpUrl}/${config.streamKey}`;
  const fileName = path.basename(filePath);
  
  log(`🎬 Streaming: ${fileName}`);
  log(`📤 Output: ${outputUrl}`);

  if (!fs.existsSync(filePath)) {
    log(`❌ File not found: ${filePath}`);
    return;
  }

  const ffmpegArgs = [
    '-re',
    '-stream_loop', '-1',
    '-i', filePath,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-tune', 'zerolatency',
    '-b:v', config.bitrate,
    '-s', config.resolution,
    '-r', config.fps,
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-ac', '2',
    '-f', 'flv',
    outputUrl
  ];

  log(`🎥 FFmpeg started`);

  const ffmpeg = spawn('ffmpeg', ffmpegArgs);

  ffmpeg.stderr.on('data', (data) => {
    const msg = data.toString();
    if (msg.includes('frame=')) {
      const match = msg.match(/frame=\s*(\d+)/);
      if (match) {
        const frame = parseInt(match[1]);
        if (frame % 60 === 0) {
          const bitrateMatch = msg.match(/bitrate=\s*([\d.]+)kbits\/s/);
          const bitrate = bitrateMatch ? bitrateMatch[1] : '?';
          log(`📊 Frame: ${frame} | Bitrate: ${bitrate}kbps`);
        }
      }
    } else if (msg.includes('Error') || msg.includes('error')) {
      log(`❌ FFmpeg: ${msg.trim()}`);
    }
  });

  ffmpeg.on('close', (code) => {
    if (code === 0) {
      log('✅ Stream finished successfully');
      log('🔄 Restarting stream...');
      setTimeout(() => streamFile(filePath), 2000);
    } else {
      log(`❌ FFmpeg exited with code ${code}`);
      log('🔄 Retrying in 5 seconds...');
      setTimeout(() => streamFile(filePath), 5000);
    }
  });

  ffmpeg.on('error', (err) => {
    log(`❌ Process error: ${err.message}`);
    if (err.message.includes('spawn ffmpeg ENOENT')) {
      log('📝 FFmpeg not found! Please install FFmpeg');
    }
    setTimeout(() => streamFile(filePath), 10000);
  });

  return ffmpeg;
}

// ============================================
// MAIN
// ============================================
const mediaFiles = scanMediaFolder();

if (mediaFiles.length === 0) {
  log(`❌ No media files found. Exiting...`);
  log(`📝 Please add MP4 files to: ${config.mediaFolder}`);
  process.exit(1);
}

let currentIndex = 0;
function getNextFile() {
  if (config.loopMode === 'random') {
    const randomIndex = Math.floor(Math.random() * mediaFiles.length);
    return path.join(config.mediaFolder, mediaFiles[randomIndex]);
  } else {
    const file = path.join(config.mediaFolder, mediaFiles[currentIndex]);
    currentIndex = (currentIndex + 1) % mediaFiles.length;
    return file;
  }
}

const firstFile = getNextFile();
log(`🎯 Starting with: ${path.basename(firstFile)}`);
log(`🔄 Loop Mode: ${config.loopMode}`);

streamFile(firstFile);

process.on('SIGINT', () => {
  log(`👋 Shutting down ${config.channelName}...`);
  process.exit(0);
});

process.on('SIGTERM', () => {
  log(`👋 Shutting down ${config.channelName}...`);
  process.exit(0);
});

log(`✅ ${config.channelName} Streamer started. Press Ctrl+C to stop.`);