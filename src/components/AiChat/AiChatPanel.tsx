import React, { useEffect, useRef } from 'react';
import {
  Badge,
  Button,
  Switch,
  Text,
} from '@fluentui/react-components';
import {
  ArrowClockwise16Regular,
  Chat16Regular,
  Copy16Regular,
  CursorClickRegular,
  DocumentText16Regular,
  Flash16Regular,
  LockClosed16Regular,
  Send16Regular,
  Sparkle16Regular,
  Stop16Regular,
} from '@fluentui/react-icons';
import { ChatMessage } from '@/features/aiChat/types';
import { stripMarkdownToPlainText } from '@/features/aiChat/wordMarkdownHtml';

export interface AiChatPanelProps {
  isPro: boolean;
  hasApiKey: boolean;
  onRequirePro: () => void;
  onOpenSettings: () => void;
  messages: ChatMessage[];
  inputValue: string;
  setInputValue: (v: string) => void;
  isSending: boolean;
  autoWriteToWord: boolean;
  setAutoWriteToWord: (v: boolean) => void;
  includeSelection: boolean;
  onToggleSelection: (v: boolean) => void;
  onRefreshSelection: () => void;
  attachedSelectionText: string;
  rollingSummary: string;
  showLongChatBanner: boolean;
  onSendMessage: (overridePrompt?: string) => void;
  onStopGeneration: () => void;
  onInsertDraft: (messageId: string, mode: 'replace' | 'after') => void;
  onCopyDraft: (markdown: string) => void;
  onResetChat: (keepLastDraft?: boolean) => void;
}

const QUICK_PROMPTS = [
  '১টি সুন্দর ছুটির আবেদনপত্র লিখে দিন',
  'সিলেক্ট করা লেখাটি ৩ পয়েন্টে সংক্ষেপ করুন',
  'সিলেক্ট করা লেখাটি শুদ্ধ ও প্রফেশনাল বাংলায় অনুবাদ করুন',
  'অফিসের সভার নোটিশ ও এজেন্ডা টেবিলসহ লিখুন',
];

export const AiChatPanel: React.FC<AiChatPanelProps> = ({
  isPro,
  hasApiKey,
  onRequirePro,
  onOpenSettings,
  messages,
  inputValue,
  setInputValue,
  isSending,
  autoWriteToWord,
  setAutoWriteToWord,
  includeSelection,
  onToggleSelection,
  onRefreshSelection,
  attachedSelectionText,
  rollingSummary,
  showLongChatBanner,
  onSendMessage,
  onStopGeneration,
  onInsertDraft,
  onCopyDraft,
  onResetChat,
}) => {
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 44), 120)}px`;
  }, [inputValue]);

  if (!isPro) {
    return (
      <div className="pro-showcase-card animate-slide-up">
        <div className="pro-showcase-badge">
          <LockClosed16Regular />
          <span>PRO ফিচার</span>
        </div>
        <h3 style={{ margin: '10px 0 6px', fontSize: '16px', fontWeight: 700, color: '#1e1b4b' }}>
          ভাষা মিত্র AI চ্যাট সহকারী
        </h3>
        <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#4b5563', lineHeight: 1.55 }}>
          Microsoft Word-এর ভেতর বসেই AI-এর সাথে কথা বলে যেকোনো বাংলা লেখা, চিঠি, সারসংক্ষেপ বা টেবিল তৈরি করুন এবং সরাসরি ডকুমেন্টে বসান।
        </p>
        <ul className="pro-showcase-list">
          <li>কথোপকথনের মাধ্যমে লেখা ধাপে ধাপে পরিমার্জন</li>
          <li>সিলেক্ট করা লেখা AI-কে দেখিয়ে জবাব, অনুবাদ বা সারসংক্ষেপ</li>
          <li>স্মার্ট পিন্ড মেমোরি — দীর্ঘ চ্যাটেও মূল তথ্য হারায় না</li>
          <li>১-ক্লিক ইনসার্ট অথবা সরাসরি Word-এ Auto-Write সুবিধা</li>
        </ul>
        <Button appearance="primary" style={{ width: '100%', fontWeight: 700 }} onClick={onRequirePro}>
          Pro লাইসেন্স অ্যাক্টিভেট করুন
        </Button>
      </div>
    );
  }

  const selWordCount = attachedSelectionText.trim()
    ? attachedSelectionText.trim().split(/\s+/).length
    : 0;

  return (
    <div className="ai-chat-shell animate-slide-up">
      {/* Compact Top Controls */}
      <div className="ai-chat-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <Switch
            checked={autoWriteToWord}
            disabled={isSending}
            onChange={(_, d) => setAutoWriteToWord(!!d.checked)}
            label={{
              children: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600 }}>
                  <Flash16Regular style={{ color: autoWriteToWord ? '#059669' : '#6b7280' }} />
                  সরাসরি Word-এ লিখুন
                </span>
              ),
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Button
            size="small"
            appearance={includeSelection ? 'primary' : 'subtle'}
            icon={<DocumentText16Regular />}
            onClick={() => (includeSelection ? onRefreshSelection() : onToggleSelection(true))}
            disabled={isSending}
            title="Word-এর সিলেক্টেড লেখা সংযুক্ত করুন"
            style={{ fontSize: '11px', minWidth: 0, paddingInline: '7px' }}
          >
            {includeSelection && selWordCount > 0 ? `সিলেকশন (${selWordCount})` : 'সিলেকশন'}
          </Button>
          {includeSelection && (
            <button
              type="button"
              onClick={() => onToggleSelection(false)}
              title="সিলেকশন সংযোগ বন্ধ করুন"
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#6b7280',
                fontSize: '12px',
                padding: '2px 4px',
              }}
            >
              ✕
            </button>
          )}
          {messages.length > 0 && (
            <Button
              size="small"
              appearance="subtle"
              icon={<ArrowClockwise16Regular />}
              onClick={() => onResetChat(false)}
              disabled={isSending}
              title="নতুন চ্যাট শুরু করুন"
              style={{ minWidth: 0, paddingInline: '6px' }}
            >
              নতুন
            </Button>
          )}
        </div>
      </div>

      {!hasApiKey && (
        <div className="ai-chat-banner warn">
          <span>চ্যাট চালাতে আপনার Gemini API Key সেট করুন।</span>
          <Button size="small" appearance="primary" onClick={onOpenSettings}>
            Settings খুলুন
          </Button>
        </div>
      )}

      {showLongChatBanner && (
        <div className="ai-chat-banner info">
          <span>আলোচনা দীর্ঘ হয়েছে। দ্রুত ও নির্ভুল উত্তরের জন্য নতুন চ্যাট শুরু করতে পারেন।</span>
          <Button size="small" appearance="subtle" onClick={() => onResetChat(true)}>
            শেষ ড্রাফটসহ নতুন চ্যাট
          </Button>
        </div>
      )}

      {rollingSummary && (
        <div
          style={{
            fontSize: '10px',
            color: '#475569',
            background: '#f1f5f9',
            borderRadius: '8px',
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
          title={rollingSummary}
        >
          <Sparkle16Regular style={{ fontSize: '12px', color: '#6366f1', flexShrink: 0 }} />
          <span>পূর্বের আলোচনার মূল তথ্য পিন্ড মেমোরিতে সংরক্ষিত আছে</span>
        </div>
      )}

      {/* Message List */}
      <div className="ai-chat-messages">
        {messages.length === 0 ? (
          <div className="ai-chat-empty">
            <div style={{ fontSize: '28px', color: '#4f46e5', marginBottom: '6px' }}>
              <Chat16Regular />
            </div>
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#1f2937', marginBottom: '4px' }}>
              কী লিখতে সাহায্য করতে পারি?
            </div>
            <p style={{ fontSize: '11px', color: '#6b7280', margin: '0 0 10px', lineHeight: 1.5 }}>
              যেকোনো নির্দেশনা লিখুন অথবা ডকুমেন্ট থেকে কিছু সিলেক্ট করে সংক্ষেপে/অনুবাদে সাহায্য নিন।
            </p>
            <div className="ai-quick-prompts">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="ai-quick-chip"
                  disabled={!hasApiKey || isSending}
                  onClick={() => onSendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`ai-msg-row ${m.role === 'user' ? 'user' : 'assistant'}`}
            >
              <div
                className={`ai-msg-bubble ${
                  m.isError ? 'error' : m.role === 'user' ? 'user' : 'assistant'
                }`}
              >
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{m.text}</div>

                {m.attachedSelectionCount && m.attachedSelectionCount > 0 && (
                  <div style={{ fontSize: '10px', opacity: 0.85, marginTop: '4px' }}>
                    📄 সিলেকশন যুক্ত ({m.attachedSelectionCount} শব্দ)
                  </div>
                )}

                {m.draftMarkdown && (
                  <div className="ai-draft-card">
                    <div className="ai-draft-header">
                      <span>{m.draftTitle || 'প্রস্তুতকৃত লেখা'}</span>
                      {m.insertedMode && (
                        <Badge size="tiny" appearance="filled" color="success">
                          Word-এ যুক্ত ✓
                        </Badge>
                      )}
                    </div>
                    <div className="ai-draft-preview">
                      {stripMarkdownToPlainText(m.draftMarkdown)}
                    </div>
                    <div className="ai-draft-actions">
                      <Button
                        size="small"
                        appearance="primary"
                        icon={<CursorClickRegular />}
                        onClick={() => onInsertDraft(m.id, 'replace')}
                      >
                        কার্সরে বসান
                      </Button>
                      <Button
                        size="small"
                        appearance="secondary"
                        onClick={() => onInsertDraft(m.id, 'after')}
                      >
                        নিচে যোগ করুন
                      </Button>
                      <Button
                        size="small"
                        appearance="subtle"
                        icon={<Copy16Regular />}
                        onClick={() => onCopyDraft(m.draftMarkdown || '')}
                      >
                        কপি
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="ai-msg-row assistant">
            <div className="ai-msg-bubble assistant" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="loader" style={{ width: '14px', height: '14px', borderWidth: '2px' }} />
              <Text size={100}>ভাবছি ও লিখছি…</Text>
            </div>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Bottom Sticky Input */}
      <div className="ai-chat-composer">
        <textarea
          ref={composerRef}
          rows={2}
          value={inputValue}
          disabled={!hasApiKey || isSending}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (!isSending && inputValue.trim()) {
                onSendMessage();
              }
            }
          }}
          placeholder={
            hasApiKey
              ? 'লিখতে বলুন বা প্রশ্ন করুন… (Enter: পাঠান)'
              : 'প্রথমে Settings-এ API Key দিন'
          }
          className="ai-chat-input"
        />
        {isSending ? (
          <Button
            appearance="primary"
            icon={<Stop16Regular />}
            onClick={onStopGeneration}
            style={{ backgroundColor: '#dc2626', minWidth: '40px', height: '40px' }}
            title="থামুন"
          />
        ) : (
          <Button
            appearance="primary"
            icon={<Send16Regular />}
            disabled={!hasApiKey || !inputValue.trim()}
            onClick={() => onSendMessage()}
            style={{ minWidth: '40px', height: '40px' }}
            title="পাঠান"
          />
        )}
      </div>
    </div>
  );
};
