import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatMessage } from '../types';

interface ChatbotViewProps {
  messages: ChatMessage[];
  onAddMessages: (newMessages: ChatMessage[]) => Promise<void> | void;
  onResetMessages: () => Promise<void> | void;
}

export function ChatbotView({
  messages,
  onAddMessages,
  onResetMessages,
}: ChatbotViewProps) {
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isSending]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSending) return;

    setErrorMessage(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    await onAddMessages([userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const res = await fetch('https://agreeably-educator-overturn.ngrok-free.dev/mentor/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          session_id: 'student_1',
          question: trimmed,
        }),
      });

      const rawText = await res.text();
      let data: { answer?: unknown; detail?: unknown; error?: unknown; message?: unknown } | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            answer?: unknown;
            detail?: unknown;
            error?: unknown;
            message?: unknown;
          };
        } catch {
          if (!res.ok) {
            throw new Error(`서버 오류 (HTTP ${res.status})`);
          }
          throw new Error(`서버 응답을 JSON으로 해석할 수 없습니다 (HTTP ${res.status}).`);
        }
      }

      if (!res.ok) {
        const detail =
          (typeof data?.detail === 'string' && data.detail) ||
          (typeof data?.error === 'string' && data.error) ||
          (typeof data?.message === 'string' && data.message) ||
          res.statusText;
        throw new Error(`서버 오류 (HTTP ${res.status}${detail ? `: ${detail}` : ''})`);
      }

      if (typeof data?.answer !== 'string' || !data.answer.trim()) {
        throw new Error('서버 응답에 유효한 answer 값이 없습니다.');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: data.answer,
        createdAt: new Date().toISOString(),
      };
      await onAddMessages([assistantMsg]);
    } catch (err) {
      const reason = err instanceof Error ? err.message : '알 수 없는 네트워크 오류';
      setErrorMessage(`통신 에러가 발생했습니다: ${reason}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col max-w-4xl w-full mx-auto px-page-margin py-gutter-xl gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            학습 상담 챗봇
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-balance">
            학습과 관련된 궁금한 점이나 고민을 입력해 대화를 나눠보세요.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onResetMessages()}
          disabled={isSending}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50 transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            refresh
          </span>
          <span className="font-label text-label-md">새 대화</span>
        </button>
      </div>

      <section
        aria-label="챗봇 대화 영역"
        className="neo-card-shadow flex-1 flex flex-col rounded-md border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden"
      >
        <div
          ref={messagesContainerRef}
          className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg overflow-y-auto min-h-[460px] max-h-[62vh]"
        >
          {messages.map((msg) =>
            msg.role === 'assistant' ? (
              <div key={msg.id} className="flex items-start gap-gutter-md max-w-2xl">
                <span className="w-9 h-9 rounded-full bg-light-secondary border border-light-outline text-light-on-secondary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    smart_toy
                  </span>
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    배움터 AI 상담사
                  </span>
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-3 text-light-on-surface">
                    <p className="font-body text-body-lg text-pretty whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div
                key={msg.id}
                className="flex items-start justify-end gap-gutter-md self-end max-w-2xl"
              >
                <div className="flex flex-col items-end gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface-variant">나</span>
                  <div className="rounded-md bg-light-primary border border-light-outline text-light-on-primary px-gutter-md py-3">
                    <p className="font-body text-body-lg text-pretty whitespace-pre-wrap">
                      {msg.text}
                    </p>
                  </div>
                </div>
              </div>
            ),
          )}

          {isSending && (
            <div className="flex items-start gap-gutter-md max-w-2xl" aria-live="polite">
              <span className="w-9 h-9 rounded-full bg-light-secondary border border-light-outline text-light-on-secondary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  smart_toy
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  배움터 AI 상담사
                </span>
                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-3 text-light-on-surface-variant">
                  <p className="font-body text-body-lg">답변을 정리하고 있습니다...</p>
                </div>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-light-error bg-light-error-container text-light-on-error-container px-gutter-md py-3 font-body text-body-md"
            >
              {errorMessage}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center gap-gutter-md"
        >
          <label htmlFor="chat-input" className="sr-only">
            학습 상담 메시지 입력
          </label>
          <input
            id="chat-input"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="학습 상담 메시지를 입력하세요..."
            autoComplete="off"
            disabled={isSending}
            className="flex-1 min-w-0 px-gutter-md py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-lg focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !inputValue.trim()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary border border-light-outline hover:opacity-90 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-opacity duration-state-change ease-state-change shrink-0 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              send
            </span>
            <span className="font-label text-label-lg">전송</span>
          </button>
        </form>
      </section>
    </main>
  );
}
