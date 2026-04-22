/**
 * ChatPanel - Solo interview chat interface for 1:1 conversations with a persona
 * 
 * Displays the conversation history with the selected persona and provides
 * a message input. Shows persona context in the header for reference.
 * Messages auto-scroll to the bottom on new messages.
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Persona, ChatMessage } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { PERSONA_COLORS } from '../../lib/constants';

interface ChatPanelProps {
  persona: Persona;
  personaIndex: number;
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
  onBack: () => void;
}

export function ChatPanel({
  persona,
  personaIndex,
  messages,
  onSendMessage,
  isLoading,
  onBack,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const color = PERSONA_COLORS[personaIndex % PERSONA_COLORS.length];

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  /** Suggested interview questions for empty chat state */
  const suggestedQuestions = [
    `What's your first impression of ${persona.name.split(' ')[0]}?`,
    'What would make you try this product?',
    'What concerns do you have about this idea?',
    'How much would you pay for something like this?',
    'What features are must-haves for you?',
  ];

  return (
    <div className="flex flex-col h-full animate-fadeIn">
      {/* Chat header with persona info */}
      <div
        className="flex items-center gap-3 px-5 py-3 border-b border-white/5"
        style={{ background: `linear-gradient(90deg, ${color.bg}10, transparent)` }}
      >
        <button
          onClick={onBack}
          className="text-white/40 hover:text-white/70 transition-colors text-sm"
          aria-label="Back to graph"
        >
          ←
        </button>
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-md"
          style={{ background: `linear-gradient(135deg, ${color.bg}, ${color.bg}aa)` }}
        >
          {persona.avatar}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">{persona.name}</h3>
          <p className="text-[11px] text-white/40">{persona.archetype} · Tech: {persona.techComfort}/10</p>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] text-white/30">Online</span>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin">
        {/* Empty state with suggested questions */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${color.bg}30, ${color.bg}10)` }}
            >
              {persona.avatar}
            </div>
            <h4 className="text-white/70 font-medium mb-1">
              Interview {persona.name}
            </h4>
            <p className="text-xs text-white/30 mb-4 max-w-md">
              {persona.personality}
            </p>
            <div className="space-y-2 w-full max-w-sm">
              <p className="text-[10px] text-white/20 uppercase tracking-wider">Suggested Questions</p>
              {suggestedQuestions.map((question, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setInput(question);
                  }}
                  className="w-full text-left text-xs text-white/40 hover:text-white/60 px-3 py-2 rounded-lg border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat messages */}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`
                max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                ${message.role === 'user'
                  ? 'bg-indigo-600/30 text-white/90 border border-indigo-500/20 rounded-br-md'
                  : 'bg-white/5 text-white/80 border border-white/5 rounded-bl-md'
                }
              `}
            >
              {/* Persona name for assistant messages */}
              {message.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className="text-xs" style={{ color: color.bg }}>{persona.avatar}</span>
                  <span className="text-xs font-medium" style={{ color: color.bg }}>{persona.name}</span>
                </div>
              )}
              <p className="whitespace-pre-wrap">{message.content}</p>
              <time className="block text-[10px] text-white/20 mt-1.5 text-right">
                {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </time>
            </div>
          </div>
        ))}

        {/* Loading indicator when waiting for response */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: color.bg }}>{persona.avatar}</span>
                <LoadingSpinner size="sm" />
                <span className="text-xs text-white/30">typing...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="px-4 pb-4 pt-2 border-t border-white/5">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${persona.name} a question...`}
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/25 focus:border-indigo-500/50 focus:outline-none transition-all"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-all hover:scale-105 disabled:opacity-30 disabled:hover:scale-100"
            style={{
              background: `linear-gradient(135deg, ${color.bg}, ${color.bg}cc)`,
              boxShadow: `0 4px 16px ${color.glow}`,
            }}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
