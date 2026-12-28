import { Routes, Route } from 'react-router-dom';
import ChatWindow from './components/ChatWindow';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 flex flex-col">
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-lg font-black tracking-tighter bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
            CMR <span className="text-slate-400 font-normal">Agéntico</span>
          </h1>
          <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            WhatsApp · Instagram · Telegram · FB
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        <Routes>
          <Route path="/" element={<ChatWindow />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 py-4 text-center text-[10px] text-slate-500">
        Loop de Auditoría en curso · CMR / React + Cloudflare + Supabase
      </footer>
    </div>
  );
}
