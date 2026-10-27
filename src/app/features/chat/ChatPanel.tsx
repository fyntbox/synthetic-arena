/**
 * ChatPanel - Solo interview chat interface for 1:1 conversations with a persona
 *
 * Displays the conversation history with the selected persona and provides
 * a message input. Tracks interview progress towards the 5-question requirement
 * needed for Empathy Map synthesis.
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import { Persona, ChatMessage } from "../../lib/types";
import { PERSONA_COLORS } from "../../lib/constants";
import {
  ArrowLeft,
  CheckCircle2,
  Brain,
  HelpCircle,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";

interface ChatPanelProps {
  persona: Persona;
  personaIndex: number;
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  isChatting: boolean;
  onBack: () => void;
  onNavigateToEmpathyMap?: () => void;
}

const REQUIRED_QUESTIONS = 5;

/** Typewriter effect for animated assistant responses */
function TypewriterMessage({
  content,
  isAnimated,
  onComplete,
}: {
  content: string;
  isAnimated: boolean;
  onComplete?: () => void;
}) {
  const [displayedText, setDisplayedText] = useState(isAnimated ? "" : content);
  const [isTyping, setIsTyping] = useState(isAnimated);

  useEffect(() => {
    if (!isAnimated) {
      setDisplayedText(content);
      setIsTyping(false);
      return;
    }

    let currentIndex = 0;
    setDisplayedText("");
    setIsTyping(true);

    // Fast, natural typewriter speed: 12ms per tick, typing 1-3 chars per tick
    const step = Math.max(1, Math.floor(content.length / 80));
    const interval = setInterval(() => {
      currentIndex += step;
      if (currentIndex >= content.length) {
        setDisplayedText(content);
        setIsTyping(false);
        clearInterval(interval);
        onComplete?.();
      } else {
        setDisplayedText(content.slice(0, currentIndex));
      }
    }, 14);

    return () => clearInterval(interval);
  }, [content, isAnimated, onComplete]);

  return (
    <p className="whitespace-pre-wrap leading-relaxed text-sm">
      {displayedText}
      {isTyping && (
        <span className="inline-block w-1.5 h-3.5 ml-1 bg-(--color-primary) animate-pulse align-middle" />
      )}
    </p>
  );
}

export function ChatPanel({
  persona,
  personaIndex,
  messages,
  onSendMessage,
  isChatting,
  onBack,
  onNavigateToEmpathyMap,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [showTypingIndicator, setShowTypingIndicator] = useState(false);
  const [animatedMessageIds, setAnimatedMessageIds] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const color = PERSONA_COLORS[personaIndex % PERSONA_COLORS.length];

  // Auto-scroll to bottom when new messages arrive or when typing is active
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isChatting]);

  // Manage typing indicator visibility with safety timeout (15s max)
  useEffect(() => {
    if (isChatting) {
      setShowTypingIndicator(true);
      const timer = setTimeout(() => {
        setShowTypingIndicator(false);
      }, 15000);
      return () => clearTimeout(timer);
    } else {
      setShowTypingIndicator(false);
    }
  }, [isChatting]);

  // Track the newest assistant message for typewriter animation
  const latestMessage = messages[messages.length - 1];
  const latestAssistantId =
    latestMessage && latestMessage.role === "assistant" ? latestMessage.id : null;

  // Calculate answered questions
  const userMessages = messages.filter((m) => m.role === "user");
  const assistantMessages = messages.filter((m) => m.role === "assistant");
  const completedQuestions = Math.min(userMessages.length, assistantMessages.length);
  const isInterviewComplete = completedQuestions >= REQUIRED_QUESTIONS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isChatting) return;
    onSendMessage(input.trim());
    setInput("");
    inputRef.current?.blur();
  };

  /** Automatically send a recommended question on click */
  const handleAutoSendQuestion = (questionText: string) => {
    if (isChatting || !questionText) return;
    onSendMessage(questionText);
    setInput("");
  };

  /** 5 Context-rich interview questions specifically tailored to this persona */
  const suggestedQuestions = [
    `As a ${persona.archetype} (${persona.role || "participant"}), what is your primary objective in this scenario?`,
    `What is the most severe friction or bottleneck you currently experience regarding ${persona.frustrations[0]?.toLowerCase() || "system dynamics"}?`,
    `How does your position influence your relationship and trust with opposing factions or system authorities?`,
    `If you could alter or enforce one critical rule or protocol right now, what would it be and why?`,
    `What would a decisive success look like for you and your allies in the next phase of this simulation?`,
  ];

  const nextQuestionText = suggestedQuestions[completedQuestions];

  return (
    <div className="flex flex-col h-full max-h-full min-h-0 overflow-hidden animate-fadeIn bg-(--color-bg)">
      {/* ─── Chat header with persona info & 5-question interview tracker ─── */}
      <div
        className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-(--color-border) bg-(--color-surface)"
        style={{
          background: `linear-gradient(90deg, ${color.bg}12, var(--color-surface))`,
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="text-(--color-text-muted) hover:text-(--color-text) transition-colors flex items-center justify-center p-1.5 rounded-[6px] hover:bg-(--color-surface)"
            aria-label="Back to simulation"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden border-2 shrink-0"
            style={{ borderColor: color.bg }}
          >
            <img
              src={`https://i.pravatar.cc/150?u=${persona.id}`}
              alt={persona.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-(--color-text) truncate">
                {persona.name}
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-(--color-primary)/10 text-(--color-primary) font-medium">
                {persona.role || persona.archetype}
              </span>
            </div>
            <p className="text-[12px] text-(--color-text-muted) truncate">
              {persona.archetype} · Tech Comfort: {persona.techComfort}/10
            </p>
          </div>
        </div>

        {/* Interview Progress Badge (5 Questions Requirement) */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-[6px] border text-[13px] font-semibold transition-all ${
              isInterviewComplete
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                : "bg-amber-500/10 border-amber-500/20 text-amber-500"
            }`}
          >
            {isInterviewComplete ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <HelpCircle className="w-4 h-4 text-amber-500" />
            )}
            <span>
              {completedQuestions} / {REQUIRED_QUESTIONS} Questions
            </span>
          </div>
        </div>
      </div>

      {/* ─── Messages scroll area ─── */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin">
        <div className="max-w-[900px] mx-auto w-full px-4 sm:px-6 py-6 space-y-5">
          {/* Welcome Card & 5 Suggested Questions (Clicking automatically sends) */}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center px-4 py-6">
              <div
                className="w-16 h-16 rounded-[8px] flex items-center justify-center overflow-hidden border-2 mb-4 shadow-sm"
                style={{ borderColor: color.bg }}
              >
                <img
                  src={`https://i.pravatar.cc/150?u=${persona.id}`}
                  alt={persona.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <h4 className="text-lg font-semibold text-(--color-text) mb-1">
                Interviewing {persona.name}
              </h4>
              <p className="text-sm text-(--color-text-secondary) max-w-md mb-2">
                {persona.background}
              </p>
              <p className="text-[12px] text-(--color-text-muted) max-w-lg mb-6">
                Ask at least <strong>5 questions</strong> to gather the behavioral observations and mental models required to generate an Empathy Map. Click any question below to <strong>send it automatically</strong>.
              </p>

              {/* 5 Guided Questions - 1-Click Auto Send */}
              <div className="space-y-2.5 w-full max-w-xl text-left">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12px] font-medium text-(--color-text-muted) flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Recommended Interview Questions (Click to Send):
                  </span>
                </div>
                {suggestedQuestions.map((question, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={isChatting}
                    onClick={() => handleAutoSendQuestion(question)}
                    className="w-full text-left text-[13px] text-(--color-text-secondary) hover:text-(--color-text) px-3.5 py-3 rounded-[6px] border border-(--color-border) bg-(--color-surface) hover:bg-(--color-surface)/80 hover:border-(--color-primary)/50 transition-all flex items-start gap-3 group cursor-pointer disabled:opacity-50"
                  >
                    <span className="text-[11px] font-mono font-semibold text-(--color-primary) opacity-80 mt-0.5">
                      Q{i + 1}
                    </span>
                    <span className="flex-1 leading-snug">{question}</span>
                    <span className="text-[11px] font-medium text-(--color-primary) opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0 mt-0.5">
                      Send <Send className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat message bubbles */}
          {messages.map((message, idx) => {
            const isLatestAssistant =
              message.role === "assistant" &&
              message.id === latestAssistantId &&
              !animatedMessageIds.has(message.id);

            return (
              <div
                key={message.id || idx}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-[8px] px-4 py-3 text-sm shadow-xs ${
                    message.role === "user"
                      ? "bg-(--color-primary) text-(--color-bg) font-medium rounded-br-none"
                      : "bg-(--color-card-bg) border border-(--color-border) text-(--color-text) rounded-bl-none"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-(--color-border)/30">
                      <img
                        src={`https://i.pravatar.cc/150?u=${persona.id}`}
                        className="w-5 h-5 rounded-full object-cover border"
                        style={{ borderColor: color.bg }}
                        alt=""
                      />
                      <span
                        className="text-[13px] font-semibold"
                        style={{ color: color.bg }}
                      >
                        {persona.name}
                      </span>
                      <span className="text-[11px] text-(--color-text-muted) ml-auto">
                        {persona.archetype}
                      </span>
                    </div>
                  )}

                  {message.role === "assistant" ? (
                    <TypewriterMessage
                      content={message.content}
                      isAnimated={Boolean(isLatestAssistant)}
                      onComplete={() => {
                        if (message.id) {
                          setAnimatedMessageIds((prev) => new Set(prev).add(message.id));
                        }
                      }}
                    />
                  ) : (
                    <p className="whitespace-pre-wrap leading-relaxed text-sm">
                      {message.content}
                    </p>
                  )}

                  <time
                    className={`block text-[10px] mt-2 text-right ${
                      message.role === "user"
                        ? "text-inherit opacity-70"
                        : "text-(--color-text-muted)"
                    }`}
                  >
                    {message.timestamp
                      ? new Date(message.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </time>
                </div>
              </div>
            );
          })}

          {/* Typing indicator (auto-cleans on message receipt or 15s timeout) */}
          {showTypingIndicator && (
            <div className="flex justify-start animate-fadeIn">
              <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] rounded-bl-none px-4 py-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-(--color-primary) animate-bounce" />
                    <div className="w-2 h-2 rounded-full bg-(--color-primary) animate-bounce [animation-delay:0.2s]" />
                    <div className="w-2 h-2 rounded-full bg-(--color-primary) animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[12px] font-medium text-(--color-text-muted)">
                    {persona.name} is considering the question...
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Interview Complete Milestone Notification */}
          {isInterviewComplete && !isChatting && (
            <div className="p-4 rounded-[8px] bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-(--color-text)">
                    5 Questions Answered! Interview data is complete.
                  </p>
                  <p className="text-[12px] text-(--color-text-muted)">
                    {persona.name}&apos;s responses are ready for synthesis. Once 5 agent interviews are completed, you can generate an aggregated Empathy Map!
                  </p>
                </div>
              </div>
              {onNavigateToEmpathyMap && (
                <button
                  type="button"
                  onClick={onNavigateToEmpathyMap}
                  className="px-4 py-2 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
                >
                  <Brain className="w-4 h-4" />
                  <span>View Empathy Maps</span>
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* ─── Next Recommended Question 1-Click Bar (Auto-Sends Next Question) ─── */}
      {!isInterviewComplete &&
        completedQuestions < REQUIRED_QUESTIONS &&
        userMessages.length < REQUIRED_QUESTIONS &&
        nextQuestionText && (
        <div className="shrink-0 px-4 sm:px-6 py-2.5 border-t border-(--color-border) bg-(--color-surface)/95 backdrop-blur-xs flex items-center justify-between gap-3 text-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-500 font-mono font-semibold text-[11px] shrink-0 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Stage {completedQuestions + 1}/5
            </span>
            <span className="text-(--color-text-secondary) truncate font-medium">
              {nextQuestionText}
            </span>
          </div>
          <button
            type="button"
            disabled={isChatting}
            onClick={() => handleAutoSendQuestion(nextQuestionText)}
            className="shrink-0 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 active:scale-95 text-black font-semibold text-[12px] flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
          >
            <span>Ask Next Question</span>
            <Send className="w-3.5 h-3.5 text-black" />
          </button>
        </div>
      )}

      {/* ─── Message input firmly docked to the bottom ─── */}
      <div className="shrink-0 border-t border-(--color-border) bg-(--color-card-bg) p-3 sm:p-4 w-full">
        <div className="max-w-[900px] mx-auto w-full">
          <form onSubmit={handleSubmit} className="flex gap-2.5">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${persona.name} a question (Question ${completedQuestions + 1} of ${REQUIRED_QUESTIONS})...`}
              className="flex-1 rounded-[6px] border border-(--color-border) bg-(--color-surface) px-4 py-2.5 text-sm text-(--color-text) placeholder-(--color-text-muted) focus:border-(--color-primary)/50 focus:outline-none transition-all"
              disabled={isChatting}
            />
            <button
              type="submit"
              disabled={!input.trim() || isChatting}
              className="rounded-[6px] px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-40 shrink-0 flex items-center gap-2 cursor-pointer btn-experience-primary"
            >
              <span>Ask</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
