import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, SendHorizontal, Square } from 'lucide-react';
import { ai, type ChatMessage } from '../api/ai';
import { useMessages } from '../lib/messages';
import { useAsync } from '../lib/useAsync';
import { ChatText } from './ChatText';
import { Button } from './ui';

const messages = {
  en: { placeholder: 'Ask the assistant…', send: 'Send', stop: 'Stop', none: 'No assistant AI is configured.', setUp: 'Choose one in Settings', you: 'You', assistant: 'Assistant' },
  'pt-BR': { placeholder: 'Pergunte ao assistente…', send: 'Enviar', stop: 'Parar', none: 'Nenhuma IA assistente configurada.', setUp: 'Escolha uma em Configurações', you: 'Você', assistant: 'Assistente' },
};

export interface QuickAction { label: string; prompt: string; icon?: ReactNode }

interface AssistantChatProps {
  /** Rebuilt for every message, so the model always sees the current code. */
  system: () => string;
  history: ChatMessage[];
  onHistory: (history: ChatMessage[]) => void;
  quickActions?: QuickAction[];
  intro: string;
  codeActions?: (code: string, info: string) => ReactNode;
  /** Who answers, when it is not "Assistant". */
  author?: string;
  /** Keep accepting messages without a model: they are still part of the record. */
  recordOnly?: boolean;
  testId?: string;
  /** Hint in the message box, when the other side is not the assistant. */
  placeholder?: string;
}

/** The chat with the assistant model, shared by the algorithm and project screens. */
export function AssistantChat({ system, history, onHistory, quickActions = [], intro, codeActions, author, recordOnly = false, testId = 'assistant', placeholder }: AssistantChatProps) {
  const m = useMessages(messages);
  const status = useAsync(() => ai.status(), []);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [history, streaming]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || streaming !== null) return;
    const next: ChatMessage[] = [...history, { role: 'user', content: clean }];
    onHistory(next);
    setDraft('');
    setError(null);
    if (recordOnly && unavailable) return;
    setStreaming('');
    const controller = new AbortController();
    abort.current = controller;
    let answer = '';
    try {
      // Some providers require a conversation to open with the user.
      const recent = next.slice(-20);
      const messages = recent[0].role === 'assistant' ? [{ role: 'user' as const, content: '(start)' }, ...recent] : recent;
      await ai.streamChat({ system: system(), messages }, (delta) => { answer += delta; setStreaming(answer); }, controller.signal);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : String(reason));
    }
    if (answer) onHistory([...next, { role: 'assistant', content: answer }]);
    setStreaming(null);
  }

  const unavailable = !status.loading && !status.data;
  const bubbles = streaming ? [...history, { role: 'assistant' as const, content: streaming }] : history;
  return (
    <div className="assistant" data-testid={testId}>
      <div className="assistant-log" ref={log} aria-live="polite">
        <p className="muted small">{intro}</p>
        {bubbles.map((message, index) => (
          <div key={index} className={`bubble bubble-${message.role}`}>
            <span className="bubble-author">{message.role === 'user' ? m.you : author ?? m.assistant}</span>
            <ChatText text={message.content} actions={message.role === 'assistant' ? codeActions : undefined} />
          </div>
        ))}
        {streaming === '' && <LoaderCircle size={15} className="spin" />}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      {unavailable && <p className="hint-box">{m.none} <Link to="/settings">{m.setUp}</Link></p>}
      {(!unavailable || recordOnly) && (
        <>
          {quickActions.length > 0 && (
            <div className="quick-actions">
              {quickActions.map((action) => <Button key={action.label} size="sm" disabled={streaming !== null} onClick={() => void send(action.prompt)}>{action.icon}{action.label}</Button>)}
            </div>
          )}
          <form className="assistant-form" onSubmit={(event) => { event.preventDefault(); void send(draft); }}>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={placeholder ?? m.placeholder} aria-label={placeholder ?? m.placeholder} maxLength={4000} />
            {streaming === null
              ? <Button type="submit" variant="primary" size="sm" aria-label={m.send} disabled={!draft.trim()}><SendHorizontal size={14} /></Button>
              : <Button size="sm" aria-label={m.stop} onClick={() => abort.current?.abort()}><Square size={14} /></Button>}
          </form>
        </>
      )}
    </div>
  );
}
