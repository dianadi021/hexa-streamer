import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Share2, 
  Settings,
  Users,
  MessageCircle,
  MoreVertical,
  Play,
  Square,
  AlertCircle,
  Wifi,
  Camera,
  Monitor,
  Image,
  Type,
  Grid,
  Layout as LayoutIcon
} from 'lucide-react';

export default function Studio() {
  const router = useRouter();
  const { id } = router.query;
  const [isLive, setIsLive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [participants, setParticipants] = useState(4);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!id) return;

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => console.error('Camera error:', err));
  }, [id]);

  const toggleLive = () => {
    setIsLive(!isLive);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black">
      {/* Studio Layout */}
      <div className="flex flex-col h-screen">
        {/* Top Bar */}
        <div className="flex justify-between items-center px-6 py-4 bg-gray-900/80 backdrop-blur-xl border-b border-gray-800/50">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-white">Studio</h1>
            <div className="flex items-center gap-2 px-3 py-1 bg-yellow-500/20 rounded-full">
              <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
              <span className="text-xs text-yellow-400 font-medium">PREVIEW</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2 hover:bg-gray-800 rounded-lg transition text-gray-400 hover:text-white">
              <Users className="w-5 h-5" />
              <span className="text-xs ml-1">{participants}</span>
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-lg transition text-gray-400 hover:text-white">
              <MessageCircle className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-lg transition text-gray-400 hover:text-white">
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={toggleLive}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                isLive
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:shadow-xl hover:shadow-blue-500/25 text-white'
              }`}
            >
              {isLive ? (
                <>
                  <Square className="w-4 h-4" />
                  End Stream
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Go Live
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Video Area */}
          <div className="flex-1 relative">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-black">
              {isLive && (
                <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-1 bg-red-500 rounded-full">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                  <span className="text-white text-sm font-bold">LIVE</span>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                muted
                className="w-full h-full object-contain"
              />
              
              {/* Stream Info Overlay */}
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end z-20">
                <div className="bg-black/60 backdrop-blur-lg rounded-xl px-4 py-2 border border-white/10">
                  <p className="text-white text-sm font-medium">Tech Talk: AI Revolution</p>
                  <p className="text-gray-400 text-xs">12 viewers • 2:34:56</p>
                </div>
                <div className="flex items-center gap-2 bg-black/60 backdrop-blur-lg rounded-xl px-4 py-2 border border-white/10">
                  <Wifi className={`w-4 h-4 ${isLive ? 'text-green-400' : 'text-yellow-400'}`} />
                  <span className="text-white text-sm">Excellent</span>
                </div>
              </div>
            </div>
          </div>

          {/* Side Panel */}
          <div className="w-80 bg-gray-900/80 backdrop-blur-xl border-l border-gray-800/50 flex flex-col">
            {/* Scene Controls */}
            <div className="p-4 border-b border-gray-800/50">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <LayoutIcon className="w-4 h-4" />
                Scene Controls
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {['Solo', 'Split', 'PiP', 'Grid'].map((scene) => (
                  <button
                    key={scene}
                    className="p-2 bg-gray-800/50 rounded-lg text-gray-400 hover:bg-gray-700/50 hover:text-white transition text-sm"
                  >
                    {scene}
                  </button>
                ))}
              </div>
            </div>

            {/* Sources */}
            <div className="p-4 border-b border-gray-800/50">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Sources
              </h3>
              <div className="space-y-2">
                <SourceItem icon={<Camera className="w-4 h-4" />} label="Webcam" active />
                <SourceItem icon={<Monitor className="w-4 h-4" />} label="Screen Share" />
                <SourceItem icon={<Image className="w-4 h-4" />} label="Image" />
                <SourceItem icon={<Type className="w-4 h-4" />} label="Text Overlay" />
              </div>
            </div>

            {/* Participants */}
            <div className="flex-1 p-4 overflow-y-auto">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Participants ({participants})
              </h3>
              <div className="space-y-2">
                <Participant name="Host" isHost isMuted={false} isVideoOn />
                <Participant name="Guest 1" isMuted={false} isVideoOn />
                <Participant name="Guest 2" isMuted isVideoOn={false} />
                <Participant name="Guest 3" isMuted={false} isVideoOn />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="bg-gray-900/80 backdrop-blur-xl border-t border-gray-800/50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-3 rounded-full transition-all ${
                isMuted ? 'bg-red-500/20 text-red-400' : 'bg-gray-700/50 text-white hover:bg-gray-600/50'
              }`}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setIsVideoOff(!isVideoOff)}
              className={`p-3 rounded-full transition-all ${
                isVideoOff ? 'bg-red-500/20 text-red-400' : 'bg-gray-700/50 text-white hover:bg-gray-600/50'
              }`}
            >
              {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </button>
            <button className="p-3 bg-gray-700/50 text-white hover:bg-gray-600/50 rounded-full transition-all">
              <Share2 className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-800/50 rounded-lg">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-xs text-gray-400">1080p</span>
              </div>
              <div className="w-px h-4 bg-gray-700"></div>
              <span className="text-xs text-gray-400">30 fps</span>
              <div className="w-px h-4 bg-gray-700"></div>
              <span className="text-xs text-gray-400">4500 kbps</span>
            </div>
            <button className="px-4 py-2 bg-gray-700/50 text-white hover:bg-gray-600/50 rounded-lg transition">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Sub Components
function SourceItem({ icon, label, active = false }: any) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg transition cursor-pointer ${
      active ? 'bg-blue-500/20 border border-blue-500/30' : 'hover:bg-gray-800/50'
    }`}>
      <div className={`${active ? 'text-blue-400' : 'text-gray-400'}`}>
        {icon}
      </div>
      <span className={`text-sm ${active ? 'text-white' : 'text-gray-400'}`}>{label}</span>
      {active && (
        <span className="ml-auto w-1.5 h-1.5 bg-blue-400 rounded-full"></span>
      )}
    </div>
  );
}

function Participant({ name, isHost = false, isMuted = false, isVideoOn = true }: any) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 bg-gray-800/30 rounded-lg">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
        isHost ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-gray-700'
      }`}>
        <span className="text-white text-sm font-bold">
          {name.charAt(0)}
        </span>
      </div>
      <div className="flex-1">
        <p className="text-sm text-white flex items-center gap-2">
          {name}
          {isHost && <span className="text-xs text-blue-400">(Host)</span>}
        </p>
        <div className="flex items-center gap-2">
          {isMuted ? (
            <MicOff className="w-3 h-3 text-red-400" />
          ) : (
            <Mic className="w-3 h-3 text-green-400" />
          )}
          {isVideoOn ? (
            <Video className="w-3 h-3 text-green-400" />
          ) : (
            <VideoOff className="w-3 h-3 text-red-400" />
          )}
        </div>
      </div>
      <button className="text-gray-500 hover:text-white transition">
        <MoreVertical className="w-4 h-4" />
      </button>
    </div>
  );
}