const fs = require('fs');
const path = require('path');
const { exec, spawn } = require('child_process');

// ============================================
// KONFIGURASI
// ============================================
const config = {
  rtmpUrl: process.env.YOUTUBE_RTMP_URL || 'rtmp://a.rtmp.youtube.com/live2',
  streamKey: process.env.YOUTUBE_STREAM_KEY,
  mediaFolder: process.env.MEDIA_FOLDER || './media/playlist',
  loopMode: process.env.LOOP_MODE || 'random',
  bitrate: process.env.BITRATE || '2000k',
  resolution: process.env.RESOLUTION || '1280x720',
  fps: process.env.FPS || 30,
};

// ============================================
// LOGGING
// ============================================
const log = (msg) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${msg}`);
};

// ============================================
// CEK KONFIGURASI
// ============================================
log('🚀 StreamHub Streamer Starting...');
log(`📺 YouTube RTMP: ${config.rtmpUrl}`);
log(`📁 Media Folder: ${config.mediaFolder}`);

if (!config.streamKey) {
  log('❌ YOUTUBE_STREAM_KEY is required!');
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
    log('⚠️ No media files found in:', folder);
    log('📝 Please add MP4 files to the folder');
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

  // Cek apakah file ada
  if (!fs.existsSync(filePath)) {
    log(`❌ File not found: ${filePath}`);
    return;
  }

  // Build FFmpeg command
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

  log(`🎥 FFmpeg: ffmpeg ${ffmpegArgs.join(' ')}`);

  const ffmpeg = spawn('ffmpeg', ffmpegArgs);

  ffmpeg.stdout.on('data', (data) => {
    // FFmpeg output (bisa banyak, kita filter yang penting)
  });

  ffmpeg.stderr.on('data', (data) => {
    const msg = data.toString();
    // Tampilkan progress setiap 30 frame
    if (msg.includes('frame=')) {
      const match = msg.match(/frame=\s*(\d+)/);
      if (match) {
        const frame = parseInt(match[1]);
        if (frame % 60 === 0) {
          // Cari bitrate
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
      // Loop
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
      log('📝 FFmpeg not found! Please install FFmpeg:');
      log('   Mac: brew install ffmpeg');
      log('   Ubuntu: sudo apt install ffmpeg');
      log('   Windows: download from https://ffmpeg.org/');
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
  log('❌ No media files found. Exiting...');
  log('📝 Please add MP4 files to:', config.mediaFolder);
  process.exit(1);
}

// Pilih file (random atau sequential)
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

// Mulai streaming
streamFile(firstFile);

// Handle graceful shutdown
process.on('SIGINT', () => {
  log('👋 Shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  log('👋 Shutting down...');
  process.exit(0);
});

log('✅ Streamer started. Press Ctrl+C to stop.');
