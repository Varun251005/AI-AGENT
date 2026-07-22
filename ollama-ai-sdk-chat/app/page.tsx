'use client';

import { useChat } from '@ai-sdk/react';
import { useEffect, useRef, useState } from 'react';

export default function ChatPage() {
  const [inputText, setInputText] = useState('');

  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  
  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function speakText(text: string) {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const audio = new Audio(URL.createObjectURL(blob));
    audioRef.current = audio;
    audio.play();
  }

  const { messages, sendMessage, status } = useChat({
    onFinish: (message: any) => {
      if (!voiceEnabledRef.current) return;
      const text = [message.content, ...(message.parts ?? []).map((p: any) => p.type === 'text' ? p.text : '')].filter(Boolean).join('');
      if (text) speakText(text);
    }
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <main className="shell">
      <section className="card">
        <header className="header">
          <div>
            <h1>Local Ollama Chat</h1>
            <p>Model: qwen2.5:0.5b</p>
          </div>
          <div className="voice-toggle">
            <label>
              <input 
                type="checkbox" 
                checked={voiceEnabled} 
                onChange={(e) => {
                  setVoiceEnabled(e.target.checked);
                  if (!e.target.checked && audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
                }} 
              />
              Voice Output
            </label>
          </div>
        </header>

        <div className="log">
          {messages.length === 0 && <div className="system">Start chatting below.</div>}

          {messages.map(message => {
            let text = '';
            if (message.parts && Array.isArray(message.parts)) {
              text = message.parts.map((p: any) => p.type === 'text' ? p.text : '').join('');
            } else {
              text = (message as any).content || '';
            }
            return (
              <div
                key={message.id}
                className={`bubble ${message.role === 'user' ? 'user' : 'assistant'}`}
              >
                {text}
              </div>
            );
          })}

          {(status === 'submitted' || status === 'streaming') && (
            <div className="thinking">thinking...</div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="composer" onSubmit={async (e) => {
          e.preventDefault();
          if (!(inputText || '').trim() || status === 'submitted' || status === 'streaming') return;
          const text = inputText;
          setInputText('');
          await sendMessage({ text });
        }}>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your message..."
            rows={2}
            onKeyDown={async (e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!(inputText || '').trim() || status === 'submitted' || status === 'streaming') return;
                const text = inputText;
                setInputText('');
                await sendMessage({ text });
              }
            }}
          />

          <div className="actions">
            <button
              type="submit"
              className="send"
              disabled={!(inputText || '').trim() || status === 'submitted' || status === 'streaming'}
            >
              Send
            </button>
          </div>
        </form>
      </section>

      <style jsx>{`
        .shell {
          min-height: 100vh;
          display: grid;
          place-items: center;
          background: radial-gradient(circle at 10% 10%, #eaf8ff 0%, transparent 38%),
            radial-gradient(circle at 90% 90%, #eef8f2 0%, transparent 42%), #ecf2fb;
          padding: 20px;
        }

        .card {
          width: min(980px, 100%);
          background: #f7f9fd;
          border: 1px solid #cad6e7;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 14px 30px rgba(27, 56, 91, 0.08);
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          padding: 16px 18px;
          border-bottom: 1px solid #cad6e7;
          background: #f0f3f8;
        }

        .voice-toggle {
          background: #eef3fb;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid #ccd8ea;
          font-size: 14px;
          font-weight: 500;
          color: #102a46;
          user-select: none;
        }

        .voice-toggle label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
        }

        h1 {
          margin: 0;
          font-size: 28px;
          line-height: 1.1;
          color: #0f2540;
        }

        p {
          margin: 4px 0 0;
          color: #5d6d82;
          font-size: 15px;
        }

        .log {
          min-height: 380px;
          max-height: 56vh;
          overflow: auto;
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 16px;
          border-bottom: 1px solid #cad6e7;
          background: #f5f7fc;
        }

        .bubble {
          max-width: 76%;
          border-radius: 14px;
          padding: 10px 12px;
          line-height: 1.4;
          border: 1px solid #ccd8ea;
          white-space: pre-wrap;
        }

        .user {
          align-self: flex-end;
          background: #dde9ff;
          color: #102a46;
        }

        .assistant {
          align-self: flex-start;
          background: #e7faf8;
          color: #163642;
        }

        .system,
        .thinking {
          align-self: center;
          color: #5d6d82;
          background: #eef3fb;
          border: 1px solid #ccd8ea;
          border-radius: 12px;
          padding: 8px 12px;
        }

        .composer {
          padding: 12px;
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 10px;
          align-items: center;
        }

        textarea {
          width: 100%;
          border: 1px solid #b9c9df;
          border-radius: 14px;
          padding: 12px 14px;
          font: inherit;
          color: #1c2f49;
          resize: vertical;
          min-height: 62px;
          background: #f9fbff;
        }

        .actions {
          display: flex;
          gap: 8px;
        }

        .send {
          border: 0;
          border-radius: 14px;
          padding: 0 18px;
          font-weight: 700;
          cursor: pointer;
          min-height: 62px;
          background: #177a73;
          color: #fff;
        }

        .send:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 760px) {
          h1 {
            font-size: 22px;
          }

          .composer {
            grid-template-columns: 1fr;
          }

          .actions {
            justify-content: flex-end;
          }

          .bubble {
            max-width: 92%;
          }

          .send {
            min-height: 52px;
          }
        }
      `}</style>
    </main>
  );
}
