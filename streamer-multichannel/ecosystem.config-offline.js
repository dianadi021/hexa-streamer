const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  apps: [
    {
      name: 'stream-channel1',
      script: 'streamer/src/index-multi.js',
      env: {
        CHANNEL_NAME: 'channel1',
        YOUTUBE_STREAM_KEY: process.env.CHANNEL1_STREAM_KEY,
        YOUTUBE_RTMP_URL: process.env.CHANNEL1_RTMP_URL,
        MEDIA_FOLDER: process.env.CHANNEL1_MEDIA_FOLDER,
        LOOP_MODE: process.env.CHANNEL1_LOOP_MODE,
        BITRATE: process.env.CHANNEL1_BITRATE,
        RESOLUTION: process.env.CHANNEL1_RESOLUTION,
        FPS: process.env.CHANNEL1_FPS,
      },
    },
    {
      name: 'stream-channel2',
      script: 'streamer/src/index-multi.js',
      env: {
        CHANNEL_NAME: 'channel2',
        YOUTUBE_STREAM_KEY: process.env.CHANNEL2_STREAM_KEY,
        YOUTUBE_RTMP_URL: process.env.CHANNEL2_RTMP_URL,
        MEDIA_FOLDER: process.env.CHANNEL2_MEDIA_FOLDER,
        LOOP_MODE: process.env.CHANNEL2_LOOP_MODE,
        BITRATE: process.env.CHANNEL2_BITRATE,
        RESOLUTION: process.env.CHANNEL2_RESOLUTION,
        FPS: process.env.CHANNEL2_FPS,
      },
    }
  ]
};