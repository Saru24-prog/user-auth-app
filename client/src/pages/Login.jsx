import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login, notice } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
  e.preventDefault();
  if (!email || !password) { setError('Enter your email and password'); return; }
  setBusy(true); setError('');
  try {
    await login(email, password);
    // no navigate() here: the <Navigate> at the top redirects once user is set
  } catch (err) {
    setError(err.response?.data?.message || 'Login failed');
    setBusy(false);
  }
};

  return (
    <div className="login-wrap">
      <form className="card login" onSubmit={submit}>
        <h2>Sign in</h2>
        {notice && <p className="notice">{notice}</p>}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="hint">Demo: admin@demo.com / Admin@123 · manager@demo.com / Manager@123 · staff@demo.com / Staff@123</p>
      </form>
    </div>
  );
}