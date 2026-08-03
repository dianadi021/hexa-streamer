import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Studio() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    // Request camera access
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => console.error('Camera error:', err));
  }, []);

  const toggleLive = () => {
    setIsLive(!isLive);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Studio</h1>
        <button
          onClick={toggleLive}
          className={`px-6 py-3 rounded-lg font-bold transition ${
            isLive
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isLive ? '🔴 End Stream' : '▶ Go Live'}
        </button>
      </header>

      {/* Video Area */}
      <div className="p-8">
        <div className="bg-black rounded-xl overflow-hidden max-w-4xl mx-auto">
          <video
            ref={videoRef}
            autoPlay
            muted
            className="w-full aspect-video object-cover"
          />
          {isLive && (
            <div className="p-4 bg-red-600/20 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              <span className="text-red-400 font-bold">LIVE</span>
              <span className="text-gray-400 ml-4">12 viewers</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4 mt-6">
          <button className="px-6 py-2 bg-gray-700 rounded-lg text-white hover:bg-gray-600 transition">
            🎤 Mic
          </button>
          <button className="px-6 py-2 bg-gray-700 rounded-lg text-white hover:bg-gray-600 transition">
            📷 Camera
          </button>
          <button className="px-6 py-2 bg-gray-700 rounded-lg text-white hover:bg-gray-600 transition">
            🖥 Share Screen
          </button>
        </div>
      </div>
    </div>
  );
}