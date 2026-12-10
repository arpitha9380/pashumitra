import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { farmService } from '../services/farmService';
import { Farm } from '../types';
import { Sparkles, RotateCcw } from 'lucide-react';

export const AICopilotChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedScope, setSelectedScope] = useState<string>('ALL');
  const [conversationId, setConversationId] = useState<number | undefined>(undefined);
  const [messages, setMessages] = useState<{ role: 'USER' | 'AI'; content: string; aiMode?: string }[]>([
    {
      role: 'AI',
      content:
        'Hello! I am your PashuMitra AI Decision Copilot. Ask about milk drops, feed costs, overdue vaccinations, or compare your farms — I analyze your real farm records before answering.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadFarms = async () => {
      try {
        const res = await farmService.getFarms();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setFarms(res.data);
          if (res.data.length === 1) {
            setSelectedScope(String(res.data[0].id));
          }
        }
      } catch {
        // Ignore if unauthenticated
      }
    };
    if (isOpen && farms.length === 0) {
      loadFarms();
    }
  }, [isOpen, farms.length]);

  const handleResetChat = () => {
    setConversationId(undefined);
    setMessages([
      {
        role: 'AI',
        content: 'Started a fresh decision-support thread. Ask any question about your farm records!',
      },
    ]);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    if (farms.length === 0) {
      setMessages((prev) => [
        ...prev,
        { role: 'AI', content: 'No authorized farms found for your account. Register or request farm access first.' },
      ]);
      return;
    }

    const userMessage = input.trim();
    setMessages((prev) => [...prev, { role: 'USER', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const isAll = selectedScope === 'ALL';
      const res = await api.post('/ai/copilot', {
        ...(isAll ? { scope: 'ALL' } : { farmId: parseInt(selectedScope, 10) }),
        query: userMessage,
        ...(conversationId ? { conversationId } : {}),
      });
      if (res.data?.data?.conversationId) {
        setConversationId(res.data.data.conversationId);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'AI',
          content: res.data.data.response,
          aiMode: res.data.data.aiMode,
        },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'AI', content: 'AI service temporarily unavailable.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-[#15803D] hover:bg-[#166534] text-white rounded-full px-4 py-3.5 shadow-lg flex items-center gap-2 transition-all z-50"
        title="Open PashuMitra AI Copilot"
      >
        <Sparkles className="w-5 h-5" />
        <span className="text-sm font-bold">AI Copilot</span>
      </button>

      {isOpen && (
        <div
          className={`fixed z-50 bg-white shadow-2xl border border-[#DDE5DE] flex flex-col overflow-hidden transition-all duration-200 ${
            isMaximized
              ? 'inset-6 md:inset-12 rounded-2xl'
              : 'bottom-24 right-6 w-80 md:w-[420px] h-[500px] rounded-2xl'
          }`}
        >
          <div className="bg-[#15803D] p-3.5 text-white font-bold flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="text-sm truncate">PashuMitra Decision Copilot</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleResetChat}
                className="text-white/90 hover:text-white p-1"
                title="New Conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMaximized(!isMaximized)}
                className="text-white hover:text-gray-200 text-xs font-semibold px-1"
                title={isMaximized ? 'Minimize' : 'Open Fully'}
              >
                {isMaximized ? '🗕' : '🗖'}
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsMaximized(false);
                }}
                className="text-white hover:text-gray-200 px-1"
              >
                ✕
              </button>
            </div>
          </div>

          {farms.length > 0 && (
            <div className="px-3 py-2 bg-[#F6F8F5] border-b border-[#DDE5DE] flex items-center justify-between gap-2 text-xs">
              <span className="text-[#647067] font-semibold">Scope:</span>
              <select
                value={selectedScope}
                onChange={(e) => {
                  setSelectedScope(e.target.value);
                  setConversationId(undefined);
                }}
                className="flex-1 bg-white border border-[#DDE5DE] rounded-lg px-2 py-1 text-xs font-semibold text-[#17201A] focus:outline-none"
              >
                {farms.length > 1 && <option value="ALL">All Authorized Farms (Compare)</option>}
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F8F5] custom-scrollbar">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'USER' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'USER'
                      ? 'bg-[#15803D] text-white'
                      : 'bg-white border border-[#DDE5DE] text-[#17201A] shadow-xs'
                  }`}
                >
                  {m.aiMode && (
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                      {m.aiMode === 'LLM_GROUNDED' ? 'LLM + Farm Records' : 'Farm-Data Diagnostic Engine'}
                    </div>
                  )}
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#DDE5DE] text-[#647067] text-xs shadow-xs max-w-[80%] rounded-xl p-3">
                  Retrieving farm records & analyzing...
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-white border-t border-[#DDE5DE] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="e.g., Why did milk drop while feed expenses rose?"
              className="flex-1 border border-[#DDE5DE] rounded-xl px-3 py-2 outline-none focus:border-[#15803D] text-xs"
            />
            <button
              onClick={handleSend}
              disabled={loading}
              className="bg-[#15803D] hover:bg-[#166534] text-white px-4 py-2 rounded-xl font-bold text-xs disabled:opacity-50"
            >
              Ask
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AICopilotChat;
