import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';

export function MessagesPage() {
  const [searchParams] = useSearchParams();
  const initialConv = Number(searchParams.get('conv') || 0);

  const { user, language, t, refreshUser, pushToast } = useApp();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<number | null>(initialConv || null);
  const [messages, setMessages] = useState<any[]>([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    try {
      const res = await apiRequest<{ conversations: any[] }>('/conversations');
      setConversations(res.conversations);
      if (!activeId && res.conversations.length > 0) {
        setActiveId(res.conversations[0].id);
      }
    } catch {
      // ignore
    }
  };

  const loadMessages = async (convId: number) => {
    try {
      const res = await apiRequest<{ messages: any[] }>(`/conversations/${convId}/messages`);
      setMessages(res.messages);
      refreshUser();
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    const interval = setInterval(() => loadMessages(activeId), 5000);
    return () => clearInterval(interval);
  }, [activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !body.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ message: any }>(`/conversations/${activeId}/messages`, {
        method: 'POST',
        body: { body: body.trim() },
      });
      setMessages((prev) => [...prev, res.message]);
      setBody('');
      loadConversations();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setSending(false);
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div>
        <h1 className="text-3xl font-display font-bold">{t.chat.title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.chat.subtitle}</p>
      </div>

      <div className="sf-surface rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] border border-[var(--border-strong)]">
        {/* Conversations List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r p-3 space-y-1.5 max-h-[540px] overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)] space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto opacity-50" />
              <p>{t.chat.noConversations}</p>
            </div>
          ) : (
            conversations.map((c) => {
              const peerName = user?.role === 'worker' ? c.company_name || c.employer_contact_name : c.worker_name;
              const peerAvatar = user?.role === 'worker' ? c.employer_logo : c.worker_avatar;
              const isSelected = c.id === activeId;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`w-full text-left p-3 rounded-2xl flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-[#C8F169]/20 border border-[#C8F169]/50' : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <img
                    src={peerAvatar || `https://api.dicebear.com/9.x/notionists/svg?seed=${c.id}`}
                    alt={peerName}
                    className="w-10 h-10 rounded-xl object-cover shrink-0 sf-elevated"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm truncate">{peerName}</span>
                      {c.unread_count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#C8F169] text-[#090D04] text-[10px] font-extrabold">
                          {c.unread_count}
                        </span>
                      )}
                    </div>
                    {c.job_title && (
                      <div className="text-[11px] text-[#5D8700] dark:text-[#C8F169] truncate">
                        {language === 'uk' ? c.job_title_uk || c.job_title : c.job_title}
                      </div>
                    )}
                    <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">{c.last_message || '...'}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Message Thread */}
        <div className="md:col-span-8 flex flex-col h-[540px]">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)] p-6 text-center">
              {t.chat.selectConversation}
            </div>
          ) : (
            <>
              <div className="p-4 border-b flex items-center justify-between bg-[var(--bg-elevated)]/40">
                <div>
                  <div className="font-display font-bold text-sm">
                    {user?.role === 'worker'
                      ? activeConv.company_name || activeConv.employer_contact_name
                      : activeConv.worker_name}
                  </div>
                  {activeConv.job_title && (
                    <div className="text-xs text-[var(--text-muted)]">
                      {language === 'uk' ? activeConv.job_title_uk || activeConv.job_title : activeConv.job_title} ·{' '}
                      {activeConv.shift_date}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {messages.map((m) => {
                  const isMine = m.sender_id === user?.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? 'bg-[#C8F169] text-[#090D04] font-medium rounded-br-sm'
                            : 'sf-elevated rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <div className={`text-[10px] mt-1 ${isMine ? 'text-[#090D04]/60' : 'text-[var(--text-muted)]'}`}>
                          {String(m.created_at).slice(11, 16)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t flex items-center gap-2">
                <input
                  type="text"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={t.chat.typeMessage}
                  className="sf-input flex-1 px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || !body.trim()}
                  className="sf-btn-lime px-4 py-2.5 rounded-xl text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.chat.send}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
