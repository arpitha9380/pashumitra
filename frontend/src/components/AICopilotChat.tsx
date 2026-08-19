import React, { useState } from 'react';
import api from '../services/api';

export const AICopilotChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messages, setMessages] = useState<{role: 'USER' | 'AI', content: string}[]>([
    { role: 'AI', content: 'Hello! I am your PashuMitra AI Copilot. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage = input.trim();
    setMessages(prev => [...prev, { role: 'USER', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/copilot', {
        farmId: 1, // Hardcoded for simplicity
        query: userMessage
      });
      setMessages(prev => [...prev, { role: 'AI', content: res.data.data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'AI', content: 'AI service temporarily unavailable.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg flex items-center justify-center transition-all z-50"
      >
        <span className="text-xl font-bold">🌾 AI</span>
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className={`fixed z-50 bg-white shadow-2xl border border-gray-200 flex flex-col overflow-hidden transition-all duration-200 ${
          isMaximized 
            ? 'inset-6 md:inset-12 rounded-2xl' 
            : 'bottom-24 right-6 w-80 md:w-96 h-[450px] rounded-lg'
        }`}>
          <div className="bg-blue-600 p-4 text-white font-bold flex justify-between items-center">
            <span>PashuMitra AI Copilot</span>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsMaximized(!isMaximized)} 
                className="text-white hover:text-gray-200 text-xs font-semibold px-1"
                title={isMaximized ? "Minimize" : "Open Fully"}
              >
                {isMaximized ? "🗕" : "🗖"}
              </button>
              <button onClick={() => { setIsOpen(false); setIsMaximized(false); }} className="text-white hover:text-gray-200">✕</button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'USER' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-lg p-3 ${m.role === 'USER' ? 'bg-blue-500 text-white' : 'bg-white border border-gray-200 text-gray-800 shadow-sm'}`}>
                  <p className="text-sm">{m.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 text-gray-500 text-sm shadow-sm max-w-[80%] rounded-lg p-3">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-white border-t border-gray-200 flex">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about your farm..."
              className="flex-1 border rounded-l-lg px-3 py-2 outline-none focus:border-blue-500 text-sm"
            />
            <button 
              onClick={handleSend}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-r-lg font-medium text-sm disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AICopilotChat;
