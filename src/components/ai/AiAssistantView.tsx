import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { ChatMessage } from '../../types';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Clock,
  RefreshCw,
  Copy,
  Check,
  Building2,
  DollarSign,
  Package,
  Layers,
} from 'lucide-react';

export const AiAssistantView: React.FC = () => {
  const { tenant } = useAuth();
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      text: `### Welcome to Shyam Business AI Assistant! 🌟\n\nI am your AI Executive Advisor for **${tenant?.name || 'your business'}** (${tenant?.city}, ${tenant?.state}).\n\nI have complete real-time access to your database records:\n- **Sales & Invoices**\n- **Customer Khata & Receivables**\n- **Inventory & Low Stock Alerts**\n- **GSTR-1 Tax Liabilities**\n\nYou can ask in **English, Hindi, or Hinglish**. Try one of the quick prompts below or type your custom query!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const categorizedPrompts = [
    {
      title: 'Sales & Revenue',
      icon: TrendingUp,
      prompts: [
        'What were my sales this month?',
        'Which products are selling the most?',
        'Compare today sales with yesterday.',
      ],
    },
    {
      title: 'Khata & Receivables',
      icon: Clock,
      prompts: [
        'Which customers have pending payments?',
        'Who owes more than ₹10,000?',
        'Draft a polite WhatsApp reminder message.',
      ],
    },
    {
      title: 'Stock & Inventory',
      icon: Package,
      prompts: [
        'Which products are low in stock?',
        'What is my total inventory valuation at cost?',
        'Which items need immediate reordering?',
      ],
    },
    {
      title: 'Executive Summary',
      icon: Sparkles,
      prompts: [
        'Give me a complete summary of my business.',
        'Hinglish: Aaj kitna munafa aur bikri hua?',
        'What should I prioritize today to increase cash flow?',
      ],
    },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (customText?: string) => {
    const text = (customText || inputMessage).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const res = await api.askAi(text, messages);
      const aiMsg: ChatMessage = {
        id: `msg_ai_${Date.now()}`,
        sender: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        sender: 'assistant',
        text: `Sorry, could not process request: ${err.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div id="ai-assistant-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-indigo-500/30 px-2 py-0.5 text-xs font-semibold text-indigo-200 border border-indigo-500/40">
              Powered by Google Gemini 3.7 Flash
            </span>
            <span className="text-xs text-slate-300 font-mono">Tenant ID: {tenant?.id}</span>
          </div>
          <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            AI Business Advisor
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Real-time contextual conversational analytics for <span className="font-semibold text-white">{tenant?.name}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs backdrop-blur-md border border-white/10">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Encrypted Multi-Tenant Context</span>
          </div>
        </div>
      </div>

      {/* Suggested Category Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {categorizedPrompts.map((cat, idx) => {
          const Icon = cat.icon;
          return (
            <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-slate-800 text-xs mb-2">
                <Icon className="h-4 w-4 text-indigo-600" />
                <span>{cat.title}</span>
              </div>
              <div className="space-y-1.5">
                {cat.prompts.map((p, pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => handleSendMessage(p)}
                    className="w-full text-left rounded-lg bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 p-2 text-[11px] font-medium text-slate-700 transition-colors line-clamp-1 border border-slate-100"
                  >
                    &bull; {p}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Interactive Chat Window */}
      <div className="flex flex-col h-[520px] rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {messages.map((msg) => {
            const isAi = msg.sender === 'assistant';
            return (
              <div key={msg.id} className={`flex gap-3 ${isAi ? 'items-start' : 'justify-end'}`}>
                {isAi && (
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shrink-0 mt-0.5 shadow-xs">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`relative rounded-2xl p-4 max-w-[80%] leading-relaxed ${
                    isAi
                      ? 'bg-slate-50 border border-slate-200 text-slate-900 rounded-tl-xs'
                      : 'bg-slate-900 text-white rounded-tr-xs shadow-xs'
                  }`}
                >
                  <div className="whitespace-pre-line break-words text-xs leading-relaxed">{msg.text}</div>
                  <div className="mt-2 flex items-center justify-between gap-4 text-[10px] opacity-70 border-t border-slate-200/40 pt-1">
                    <span>{msg.timestamp}</span>
                    {isAi && (
                      <button
                        type="button"
                        onClick={() => copyText(msg.id, msg.text)}
                        className="hover:opacity-100 flex items-center gap-1 font-semibold"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex gap-3 items-start">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shrink-0">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-2xl rounded-tl-xs bg-slate-100 p-3.5 text-slate-500 flex items-center gap-2">
                <span>Analyzing database state...</span>
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600"></span>
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600 [animation-delay:0.2s]"></span>
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600 [animation-delay:0.4s]"></span>
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="border-t border-slate-200 p-4 bg-slate-50/50">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask anything (e.g. 'Aaj kitna revenue hua?', 'Which stock is lowest?', 'Who owes payments?')..."
              className="flex-1 rounded-xl border border-slate-300 bg-white py-3 px-4 text-xs focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || isTyping}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40 transition-all"
            >
              <span>Ask Advisor</span>
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
