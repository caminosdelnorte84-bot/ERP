import { useState, useEffect, useRef } from 'react';
import { useCrmStore } from '../store/useCrmStore';

export default function ChatWindow() {
  const { messages, isLoading, fetchMessages, sendMessage, activeConversationId, setActiveConversation } = useCrmStore();
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Simulate active conversation (in real app from URL / store)
  useEffect(() => {
    const convId = 'conv-demo-001';
    setActiveConversation(convId);
    fetchMessages(convId);
  }, [fetchMessages, setActiveConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !activeConversationId) return;
    sendMessage(activeConversationId, input.trim());
    setInput('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[70vh]">
      <div className="bg-gradient-to-r from-cyan-900/40 to-indigo-900/40 px-6 py-4 border-b border-slate-700/60 flex items-center justify-between">
        <div>
          <h3 className="font-black text-white">Conversación Activa</h3>
          <p className="text-[11px] text-slate-400">Canal: WhatsApp Business · Cliente: Demo</p>
        </div>
        <span className={`text-xs font-black px-2.5 py-1 rounded-full border ${isLoading ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
          {isLoading ? 'Cargando...' : 'Conectado'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-950/50">
        {messages.length === 0 && (
          <div className="text-center text-slate-500 text-sm py-10">
            <i className="fa-solid fa-comment-dots text-3xl text-cyan-500/40 mb-3 block"></i>
            No hay mensajes aún. Prueba enviar uno.
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm shadow-lg ${m.direction === 'outbound' ? 'bg-cyan-600 text-white rounded-br-md' : 'bg-slate-800 text-slate-200 rounded-bl-md border border-slate-700/50'}`}>
              <p>{m.content}</p>
              <span className="text-[10px] opacity-70 block mt-1">{new Date(m.created_at).toLocaleTimeString('es-AR')}</span>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900 flex gap-3 items-center">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Escribí un mensaje..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 placeholder:text-slate-500"
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          className="bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-black px-5 py-3 rounded-xl text-sm hover:brightness-110 disabled:opacity-40 transition shadow-lg shadow-cyan-500/20"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
