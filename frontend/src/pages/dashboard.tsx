import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Dashboard() {
  const [broadcasts, setBroadcasts] = useState([]);

  useEffect(() => {
    // Fetch broadcasts
    const token = localStorage.getItem('token');
    if (token) {
      fetch('http://localhost:4000/broadcasts', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => res.json())
        .then(data => setBroadcasts(data))
        .catch(() => {});
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-900">
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex justify-between items-center max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <Link
            href="/studio/new"
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg text-white font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all"
          >
            + New Broadcast
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <p className="text-gray-400 text-sm">Total Broadcasts</p>
            <p className="text-3xl font-bold text-white mt-2">12</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <p className="text-gray-400 text-sm">Live Now</p>
            <p className="text-3xl font-bold text-green-400 mt-2">1</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <p className="text-gray-400 text-sm">Total Viewers</p>
            <p className="text-3xl font-bold text-white mt-2">2.5K</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
            <p className="text-gray-400 text-sm">Engagement</p>
            <p className="text-3xl font-bold text-blue-400 mt-2">89%</p>
          </div>
        </div>

        {/* Recent Broadcasts */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Recent Broadcasts</h2>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center p-4 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition">
                <div>
                  <p className="text-white font-medium">Tech Talk: AI Revolution</p>
                  <p className="text-sm text-gray-400">2 hours ago • 342 views</p>
                </div>
                <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-semibold">
                  LIVE
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}