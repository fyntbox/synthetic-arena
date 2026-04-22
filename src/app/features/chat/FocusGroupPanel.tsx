/**
 * FocusGroupPanel - Multi-agent discussion panel
 * 
 * Allows users to pose questions/topics to all personas simultaneously.
 * Each persona responds in turn, referencing and reacting to each other's
 * comments. Messages are color-coded by persona.
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Persona, ChatMessage } from '../../lib/types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { PERSONA_COLORS } from '../../lib/constants';

interface FocusGroupPanelProps {
  personas: Persona[];
  messages: ChatMessage[];
  onSubmitTopic: (topic: string) => void;
  isLoading: boolean;
}

export function FocusGroupPanel({
  personas,
  messages,
  onSubmitTopic,
  isLoading,
}: FocusGroupPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSubmitTopic(input.trim());
    setInput('');
  };

  /** Find persona index for color-coding messages */
  const getPersonaIndex = (personaId?: string): number => {
    if (!personaId) return 0;
    return personas.findIndex(p => p.id === personaId);
  };

  /** Suggested focus group topics */
  const suggestedTopics = [
    'What are your initial reactions to this product idea?',
    'What would prevent you from using this?',
    'How does this compare to what you currently use?',
    'Would you recommend this to a colleague? Why or why not?',
  ];

  return (
    <div className="flex flex-col h-full animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/5 bg-gradient-to-r from-violet-500/10 to-transparent">
        <span className="text-lg">👥</span>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-white">Focus Group Discussion</h3>
          <p className="text-[11px] text-white/40">
            {personas.map(p => p.name).join(', ')}
          </p>
        </div>
        {/* Persona avatars */}
        <div className="flex -space-x-2">
          {personas.map((persona, i) => {
            const color = PERSONA_COLORS[i % PERSONA_COLORS.length];
            return (
              <div
                key={persona.id}
                className="w-7 h-7 rounded-full flex items-center justify-center text-sm border-2 border-[#0a0a1a]"
                style={{ background: color.bg }}
                title={persona.name}
              >
                {persona.avatar}
              </div>
            );
          })}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin">
        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 flex items-center justify-center text-3xl mb-4">
              👥
            </div>
            <h4 className="text-white/70 font-medium mb-1">Start a Focus Group</h4>
            <p className="text-xs text-white/30 mb-4 max-w-md">
              Pose a question or topic and all personas will respond, reacting to each other&apos;s perspectives.
            </p>
            <div className="space-y-2 w-full max-w-sm">
              <p className="text-[10px] text-white/20 uppercase tracking-wider">Suggested Topics</p>
              {suggestedTopics.map((topic, i) => (
                <button
                  key={i}
                  onClick={() => setInput(topic)}
                  className="w-full text-left text-xs text-white/40 hover:text-white/60 px-3 py-2 rounded-lg border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((message) => {
          const pIndex = getPersonaIndex(message.personaId);
          const color = PERSONA_COLORS[pIndex >= 0 ? pIndex % PERSONA_COLORS.length : 0];
          const persona = message.personaId ? personas.find(p => p.id === message.personaId) : null;

          return (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`
                  max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                  ${message.role === 'user'
                    ? 'bg-indigo-600/30 text-white/90 border border-indigo-500/20 rounded-br-md'
                    : 'bg-white/5 text-white/80 border rounded-bl-md'
                  }
                `}
                style={message.role === 'assistant' ? { borderColor: `${color.bg}30` } : undefined}
              >
                {/* Persona header for assistant messages */}
                {message.role === 'assistant' && persona && (
                  <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-white/5">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
                      style={{ background: `${color.bg}40` }}
                    >
                      {persona.avatar}
                    </div>
                    <span className="text-xs font-semibold" style={{ color: color.bg }}>
                      {persona.name}
                    </span>
                    <span className="text-[10px] text-white/20">{persona.archetype}</span>
                  </div>
                )}
                {message.role === 'user' && (
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="text-[10px] text-white/40 font-medium">🎙️ Moderator</span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2">
                <LoadingSpinner size="sm" />
                <span className="text-xs text-white/30">Personas are discussing...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-white/5">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the group a question or introduce a topic..."
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/25 focus:border-violet-500/50 focus:outline-none transition-all"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-4 py-2.5 text-sm font-medium text-white shadow-[0_4px_16px_rgba(139,92,246,0.3)] transition-all hover:scale-105 disabled:opacity-30 disabled:hover:scale-100"
          >
            Ask All
          </button>
        </form>
      </div>
    </div>
  );
}
