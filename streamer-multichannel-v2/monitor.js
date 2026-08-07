const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

function monitorChannels() {
  console.clear();
  console.log('=' .repeat(60));
  console.log('📊 MULTI-CHANNEL STREAMER MONITOR');
  console.log('=' .repeat(60));
  console.log(`🕐 ${new Date().toLocaleString()}`);
  console.log('=' .repeat(60));
  
  // Check PM2 status
  exec('pm2 list', (error, stdout) => {
    if (error) {
      console.log('❌ PM2 not running');
      return;
    }
    console.log(stdout);
  });
  
  // Check cache usage
  const channels = ['channel1', 'channel2'];
  for (const channel of channels) {
    const cachePath = `./cache/${channel}`;
    if (fs.existsSync(cachePath)) {
      const files = fs.readdirSync(cachePath);
      let totalSize = 0;
      for (const file of files) {
        const stats = fs.statSync(path.join(cachePath, file));
        totalSize += stats.size;
      }
      console.log(`📁 ${channel} cache: ${files.length} files, ${(totalSize / 1024 / 1024 / 1024).toFixed(2)}GB`);
    } else {
      console.log(`📁 ${channel} cache: Not initialized`);
    }
  }
  
  console.log('=' .repeat(60));
  console.log('Press Ctrl+C to stop monitoring');
}

// Run every 5 seconds
setInterval(monitorChannels, 5000);
monitorChannels();