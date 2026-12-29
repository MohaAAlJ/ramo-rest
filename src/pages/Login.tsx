import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Field } from '../components/ui';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { profile, loading, signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  if (!loading && profile) return <Navigate to="/admin" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure('');
    try {
      await signIn(username, password);
    } catch (cause) {
      setFailure(errorMessage(cause));
      setBusy(false);
    }
  };
  return (
    <main className="container page">
      <form className="card login-card" onSubmit={submit}>
        <img src="/images/branding/roma-logo.png" alt="" width="104" height="104" />
        <h1>دخول الفريق</h1>
        <Field label="اسم المستخدم"><input required dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} /></Field>
        <Field label="كلمة المرور"><input required type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {failure && <p className="notice notice-error" role="alert">{failure}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'جاري الدخول...' : 'تسجيل الدخول'}</button>
      </form>
    </main>
  );
}
