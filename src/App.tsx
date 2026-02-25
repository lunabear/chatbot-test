import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Sparkles, MessageSquare, Info } from 'lucide-react';
import Markdown from 'react-markdown';
import { chatWithGemini } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'model';
  content: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      content: '안녕하세요! **코치들을 위한 AI 교육** 프로그램에 대해 궁금한 점이 있으신가요? 박종혁 코치님의 교육 과정이나 AI 개념에 대해 무엇이든 물어보세요.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const history = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const stream = await chatWithGemini(userMessage, history);
      
      let fullResponse = '';
      setMessages((prev) => [...prev, { role: 'model', content: '' }]);

      for await (const chunk of stream) {
        const text = chunk.text || '';
        fullResponse += text;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = fullResponse;
          return newMessages;
        });
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        { role: 'model', content: '죄송합니다. 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#f5f5f5] font-sans text-[#1a1a1a]">
      {/* Header */}
      <header className="bg-white border-b border-black/5 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">코치들을 위한 AI 교육</h1>
            <p className="text-xs text-black/50 font-medium uppercase tracking-wider">AI Coaching Assistant</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            Online
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-4xl mx-auto w-full">
        {messages.map((message, index) => (
          <div
            key={index}
            className={cn(
              "flex gap-4 max-w-[85%] animate-in fade-in slide-in-from-bottom-2 duration-300",
              message.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1",
              message.role === 'user' ? "bg-black" : "bg-white border border-black/5 shadow-sm"
            )}>
              {message.role === 'user' ? (
                <User className="text-white w-5 h-5" />
              ) : (
                <Bot className="text-black w-5 h-5" />
              )}
            </div>
            <div className={cn(
              "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
              message.role === 'user' 
                ? "bg-black text-white rounded-tr-none" 
                : "bg-white text-[#1a1a1a] rounded-tl-none border border-black/5"
            )}>
              <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-black/5 prose-pre:text-black">
                <Markdown>{message.content}</Markdown>
              </div>
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1].role === 'user' && (
          <div className="flex gap-4 mr-auto max-w-[85%] animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-white border border-black/5 shadow-sm flex items-center justify-center shrink-0">
              <Loader2 className="text-black w-5 h-5 animate-spin" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-tl-none bg-white border border-black/5 text-sm">
              생각 중...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="p-4 md:p-6 bg-white border-t border-black/5">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="relative group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="교육 과정이나 AI에 대해 물어보세요..."
              className="w-full bg-[#f9f9f9] border border-black/5 rounded-2xl px-6 py-4 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-black/5 focus:bg-white transition-all"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2 justify-center">
            {[
              "8주 커리큘럼 알려줘",
              "박종혁 강사님은 누구야?",
              "LLM이 뭐야?",
              "Gems가 뭐야?"
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => setInput(suggestion)}
                className="text-[11px] font-semibold uppercase tracking-wider text-black/40 hover:text-black px-3 py-1.5 border border-black/5 rounded-full hover:bg-black/5 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-center text-black/30 mt-4 font-medium">
            © 2026 코치들을 위한 AI 교육. Powered by Gemini.
          </p>
        </div>
      </footer>
    </div>
  );
}
