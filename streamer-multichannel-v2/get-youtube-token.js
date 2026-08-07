// get-youtube-token.js  (CLI / Device Flow version)
// -----------------------------------------------------------------
// Untuk lingkungan yang TIDAK punya browser sama sekali (server/VPS
// full CLI). Kamu cukup buka link pendek + masukkan kode di browser
// perangkat LAIN (HP kamu misalnya) — script ini sendiri tetap
// jalan murni di terminal, tidak butuh localhost/browser lokal.
//
// SYARAT: OAuth Client ID di Google Cloud Console harus bertipe
// "TV and Limited Input devices" (bukan "Desktop app").
//
// CARA PAKAI:
//   1. npm install axios          (kalau belum ada di folder ini)
//   2. node get-youtube-token.js
//   3. Ikuti instruksi yang muncul di terminal
// -----------------------------------------------------------------

const readline = require('readline');
const axios = require('axios');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log('=== YouTube OAuth Refresh Token Generator (CLI / Device Flow) ===\n');
  console.log('Ambil CLIENT ID dan CLIENT SECRET dari Google Cloud Console');
  console.log('(OAuth Client ID bertipe "TV and Limited Input devices").\n');

  const clientId = (await ask('Client ID: ')).trim();
  const clientSecret = (await ask('Client Secret: ')).trim();
  rl.close();

  // ---- Step 1: minta device code & user code ----
  let deviceData;
  try {
    const res = await axios.post(
      'https://oauth2.googleapis.com/device/code',
      null,
      {
        params: {
          client_id: clientId,
          scope: 'https://www.googleapis.com/auth/youtube'
        }
      }
    );
    deviceData = res.data;
  } catch (err) {
    console.error('❌ Gagal minta device code:', err.response ? err.response.data : err.message);
    return;
  }

  const { device_code, user_code, verification_url, expires_in, interval } = deviceData;

  console.log('\n--------------------------------------------------------------');
  console.log('1. Di HP atau komputer MANAPUN yang ada browser, buka:\n');
  console.log('   ' + verification_url);
  console.log('\n2. Masukkan kode ini saat diminta:\n');
  console.log('   ' + user_code);
  console.log('\n3. Login dengan akun Google pemilik channel YouTube, lalu Allow.');
  console.log('   (Kode ini berlaku selama ' + Math.floor(expires_in / 60) + ' menit)');
  console.log('--------------------------------------------------------------\n');
  console.log('Menunggu kamu menyelesaikan langkah di atas di perangkat lain...');

  // ---- Step 2: poll token endpoint sampai user selesai approve ----
  let pollIntervalMs = (interval || 5) * 1000;
  const deadline = Date.now() + (expires_in || 1800) * 1000;

  while (Date.now() < deadline) {
    await sleep(pollIntervalMs);
    process.stdout.write('.');

    try {
      const tokenRes = await axios.post('https://oauth2.googleapis.com/token', null, {
        params: {
          client_id: clientId,
          client_secret: clientSecret,
          device_code,
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
        }
      });

      const { refresh_token } = tokenRes.data;
      console.log('\n\n=== SUKSES! Simpan 3 nilai ini ke .env di VPS kamu ===\n');
      console.log(`YOUTUBE_CLIENT_ID=${clientId}`);
      console.log(`YOUTUBE_CLIENT_SECRET=${clientSecret}`);
      console.log(`YOUTUBE_REFRESH_TOKEN=${refresh_token}`);
      console.log('\nRefresh token ini permanen (tidak expired) selama kamu tidak mencabut');
      console.log('akses aplikasinya secara manual. Simpan baik-baik, jangan share ke siapapun.');
      return;
    } catch (err) {
      const errorCode = err.response && err.response.data && err.response.data.error;

      if (errorCode === 'authorization_pending') {
        continue; // wajar, user belum selesai klik Allow — lanjut polling
      }
      if (errorCode === 'slow_down') {
        pollIntervalMs += 5000; // Google minta kita polling lebih jarang
        continue;
      }
      if (errorCode === 'expired_token') {
        console.log('\n\n❌ Kode sudah expired. Jalankan ulang script ini untuk dapat kode baru.');
        return;
      }
      if (errorCode === 'access_denied') {
        console.log('\n\n❌ Akses ditolak saat approve. Jalankan ulang kalau mau coba lagi.');
        return;
      }

      console.error('\n\n❌ Error tak terduga:', err.response ? err.response.data : err.message);
      return;
    }
  }

  console.log('\n\n⏰ Waktu habis, kamu belum sempat approve. Jalankan ulang scriptnya.');
}

main();