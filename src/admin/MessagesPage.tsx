import { useState } from 'react';
import { Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { EmptyState, LoadState, Modal } from '../components/ui';
import { deleteMessage, getMessages, setMessageRead } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateTime } from '../lib/format';
import type { ContactMessage } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { ConfirmModal, PageHead } from './parts';
import { useAction } from './useAction';

/** The address comes from a public form: encode it so it cannot add its own mailto parameters. */
const replyLink = (email: string) =>
  `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent('رد من مطعم روما')}`;

export default function MessagesPage() {
  const { profile } = useAuth();
  const { data: messages, error, loading, reload } = useAsync(getMessages);
  const { busy, run } = useAction();
  const [reading, setReading] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);
  const canDelete = profile?.role !== 'server';
  const unread = messages?.filter((message) => !message.is_read).length ?? 0;

  const open = async (message: ContactMessage) => {
    setReading(message);
    if (!message.is_read && await run(() => setMessageRead(message.id, true))) await reload();
  };
  const remove = async (message: ContactMessage) => {
    if (!await run(() => deleteMessage(message.id), 'انحذفت الرسالة.')) return;
    setDeleting(null);
    await reload();
  };

  return (
    <>
      <PageHead title="الرسائل" description={unread ? `عندك رسائل غير مقروءة: ${unread}` : 'رسائل الزباين من صفحة تواصل معنا.'} />
      <LoadState loading={loading && !messages} error={error} onRetry={reload} />
      {messages && !messages.length && <EmptyState emoji="📭" title="لا توجد رسائل بعد" />}
      {messages && messages.length > 0 && (
        <ul className="message-list">
          {messages.map((message) => (
            <li key={message.id}>
              <button type="button" className={message.is_read ? undefined : 'unread'} onClick={() => void open(message)}>
                {message.is_read ? <MailOpen size={20} aria-label="مقروءة" /> : <Mail size={20} aria-label="غير مقروءة" />}
                <span className="message-name">{message.name}</span>
                <span className="message-preview">{message.message}</span>
                <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
              </button>
            </li>
          ))}
        </ul>
      )}
      {reading && (
        <Modal title={`رسالة من ${reading.name}`} description={formatDateTime(reading.created_at)} onClose={() => setReading(null)} footer={<>
          <a className="btn btn-accent" href={replyLink(reading.email)}><Reply size={18} />رد بالإيميل</a>
          {canDelete && <button type="button" className="btn btn-ghost" onClick={() => { setReading(null); setDeleting(reading); }}><Trash2 size={18} />حذف</button>}
        </>}>
          <p className="muted ltr message-email">{reading.email}</p>
          <p className="message-body">{reading.message}</p>
        </Modal>
      )}
      {deleting && (
        <ConfirmModal title="حذف الرسالة" message={`متأكد من حذف رسالة ${deleting.name}؟ لا يمكن استرجاعها.`} confirmLabel="حذف الرسالة"
          busy={busy} onConfirm={() => void remove(deleting)} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}
