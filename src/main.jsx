import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import './styles.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
}) : null;
const canSignUp = import.meta.env.VITE_PUBLIC_SIGNUP === 'true';
const providers = supabase ? (import.meta.env.VITE_OAUTH_PROVIDERS || '').split(',').map(s => s.trim().toLowerCase()).filter(p => ['google', 'facebook'].includes(p)) : [];

function Icon({ name, size = 21, ...props }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...props };
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
    eye: <><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 6.2A10 10 0 0 1 12 6c6.2 0 9.5 6 9.5 6a14 14 0 0 1-3 3.5M6.2 6.3C3.8 8 2.5 12 2.5 12s3.3 6 9.5 6c.9 0 1.8-.2 2.6-.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
    arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
    spark: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    back: <><path d="m15 18-6-6 6-6"/><path d="M9 12h12"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function safeRelativePath(value) {
  if (!value || !value.startsWith('/')) return null;
  try {
    const target = new URL(value, window.location.origin);
    if (target.origin !== window.location.origin) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}

function safeRedirect() {
  const requested = new URLSearchParams(window.location.search).get('next');
  return safeRelativePath(requested) || safeRelativePath(import.meta.env.VITE_AUTHENTICATED_PATH) || '/app';
}

function App() {
  const [mode, setMode] = useState(window.location.pathname === '/reset-password' ? 'newPassword' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const title = useMemo(() => ({ login: 'Connexion', reset: 'Mot de passe oublié ?', signup: 'Créer un compte', newPassword: 'Nouveau mot de passe' }[mode]), [mode]);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const emailIssue = email && !emailValid ? 'Vérifiez le format de votre adresse e-mail.' : '';

  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('newPassword');
      if (event === 'SIGNED_IN' && window.location.pathname === '/auth/callback') window.location.assign(safeRedirect());
    });
    return () => subscription.unsubscribe();
  }, []);

  function changeMode(next) {
    setMode(next);
    setNotice(null);
    setPassword('');
  }
  function explainError() {
    setNotice({ type: 'error', text: 'Connexion impossible. Vérifiez vos informations et réessayez.' });
  }
  async function submit(event) {
    event.preventDefault();
    setNotice(null);
    if (mode !== 'newPassword' && !emailValid) {
      setNotice({ type: 'error', text: 'Saisissez une adresse e-mail valide.' });
      return;
    }
    if (mode === 'newPassword' && password.length < 8) {
      setNotice({ type: 'error', text: 'Choisissez un mot de passe d’au moins 8 caractères.' });
      return;
    }
    if (mode === 'newPassword' && password !== confirmPassword) {
      setNotice({ type: 'error', text: 'Les deux mots de passe ne correspondent pas.' });
      return;
    }
    if ((mode === 'login' || mode === 'signup') && !password) {
      setNotice({ type: 'error', text: 'Saisissez votre mot de passe.' });
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setNotice({ type: 'error', text: 'Choisissez un mot de passe d’au moins 8 caractères.' });
      return;
    }
    if (!supabase) {
      setNotice({ type: 'error', text: 'La connexion sécurisée n’est pas encore configurée. Ajoutez les paramètres Supabase au déploiement.' });
      return;
    }
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      setNotice({ type: 'error', text: 'La connexion est disponible uniquement via HTTPS.' });
      return;
    }
    setBusy(true);
    try {
      if (mode === 'newPassword') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        window.history.replaceState({}, '', '/');
        setNotice({ type: 'success', text: 'Votre mot de passe a été mis à jour. Vous pouvez maintenant vous connecter.' });
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice({ type: 'success', text: 'Si cette adresse est associée à un compte, un lien de réinitialisation vient d’être envoyé.' });
      } else if (mode === 'signup') {
        if (!canSignUp) throw new Error('SIGNUP_DISABLED');
        const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
        if (error) throw error;
        setNotice({ type: 'success', text: 'Vérifiez votre boîte e-mail pour confirmer la création de votre compte.' });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        window.location.assign(safeRedirect());
      }
    } catch (error) {
      if (error?.message === 'SIGNUP_DISABLED') {
        setNotice({ type: 'error', text: 'La création de compte n’est pas ouverte pour le moment.' });
      } else explainError();
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider) {
    setNotice(null);
    if (!supabase) {
      setNotice({ type: 'error', text: 'Le fournisseur de connexion n’est pas configuré.' });
      return;
    }
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      setNotice({ type: 'error', text: 'La connexion est disponible uniquement via HTTPS.' });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/auth/callback` } });
    if (error) {
      explainError();
      setBusy(false);
    }
  }

  return <main className="page-shell">
    <div className="backdrop" aria-hidden="true" />
    <div className="shade" aria-hidden="true" />
    <div className="ambient ambient-one" aria-hidden="true" /><div className="ambient ambient-two" aria-hidden="true" />
    <div className="content-wrap">
      <header className="brand" aria-label="AuPairworld-Mada">
        <div className="brand-mark"><Icon name="spark" size={23} /></div>
        <div><div className="brand-name">AuPairworld<span>-Mada</span></div><div className="brand-tagline">EXPLORE <i>•</i> PARTAGE <i>•</i> GRANDIS</div></div>
      </header>

      <section className="login-card" aria-labelledby="form-title">
        <div className="card-topline"><span className="eyebrow"><Icon name="shield" size={13}/> ESPACE SÉCURISÉ</span><span className="live-dot" aria-label="Connexion sécurisée" /></div>
        <div className="intro"><div className="intro-spark"><Icon name="spark" size={20}/></div><h1 id="form-title">{title}</h1><p>{mode === 'reset' ? 'Nous vous aiderons à retrouver l’accès à votre espace.' : mode === 'signup' ? 'Rejoignez une communauté qui grandit ensemble.' : mode === 'newPassword' ? 'Choisissez un nouveau mot de passe sécurisé.' : 'Ravi de vous retrouver parmi nous.'}</p></div>

        <form onSubmit={submit} noValidate>
          {mode !== 'newPassword' && <>
            <label className="field-label" htmlFor="email">Adresse e-mail</label>
            <div className={`input-wrap ${emailIssue ? 'invalid' : ''}`}>
              <Icon name="mail" size={20}/><input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="nom@exemple.com" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required aria-invalid={Boolean(emailIssue)} aria-describedby={emailIssue ? 'email-error' : undefined}/>
            </div>
            {emailIssue && <div className="field-error" id="email-error">{emailIssue}</div>}
          </>}

          {mode !== 'reset' && <>
            <div className="password-label"><label className="field-label" htmlFor="password">{mode === 'newPassword' ? 'Nouveau mot de passe' : 'Mot de passe'}</label>{mode === 'login' && <button className="text-link tiny-link" type="button" onClick={() => changeMode('reset')}>Oublié ?</button>}</div>
            <div className="input-wrap"><Icon name="lock" size={20}/><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••••••" value={password} onChange={e => setPassword(e.target.value)} minLength={mode === 'login' ? 1 : 8} maxLength={128} required aria-label="Mot de passe"/><button className="visibility-toggle" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}><Icon name={showPassword ? 'eyeOff' : 'eye'} size={19}/></button></div>
            {(mode === 'signup' || mode === 'newPassword') && <p className="helper">8 caractères minimum. Choisissez un mot de passe unique.</p>}
            {mode === 'newPassword' && <><div className="password-label"><label className="field-label" htmlFor="confirm-password">Confirmer le mot de passe</label></div><div className="input-wrap"><Icon name="lock" size={20}/><input id="confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Répétez votre mot de passe" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} maxLength={128} required/></div></>}
          </>}

          {notice && <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}><span className="notice-icon"><Icon name={notice.type === 'success' ? 'check' : 'shield'} size={16}/></span>{notice.text}</div>}
          <button className="submit-button" type="submit" disabled={busy || (mode === 'signup' && !canSignUp)}>
            {busy ? <><span className="spinner"/> Traitement…</> : <>{mode === 'reset' ? 'Envoyer le lien' : mode === 'signup' ? 'Créer mon compte' : mode === 'newPassword' ? 'Enregistrer le mot de passe' : 'Se connecter'}<span className="button-arrow"><Icon name="arrow" size={20}/></span></>}
          </button>
        </form>

        {mode === 'login' && providers.length > 0 && <>
          <div className="separator"><span>ou continuer avec</span></div>
          <div className="social-row">{providers.map(p => <button type="button" key={p} className="social-button" onClick={() => oauth(p)} disabled={busy} aria-label={`Continuer avec ${p === 'google' ? 'Google' : 'Facebook'}`}>
            {p === 'google' ? <GoogleMark/> : <FacebookMark/>}<span>{p === 'google' ? 'Google' : 'Facebook'}</span>
          </button>)}</div>
        </>}

        {mode === 'login' && canSignUp && <p className="signup-prompt">Pas encore de compte ? <button type="button" className="text-link" onClick={() => changeMode('signup')}>S’inscrire</button></p>}
        {mode !== 'login' && <button className="back-link" type="button" onClick={() => changeMode('login')}><Icon name="back" size={16}/> Retour à la connexion</button>}
        <div className="card-foot"><span className="foot-line"/><span>Vos données restent privées</span><span className="foot-line"/></div>
      </section>
      <footer className="page-footer"><span>© {new Date().getFullYear()} AuPairworld-Mada</span><span className="footer-sep">·</span><span>Explore <i>•</i> Partage <i>•</i> Grandis</span></footer>
    </div>
  </main>;
}

function GoogleMark() { return <svg viewBox="0 0 48 48" width="23" height="23" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.6 0 10.3-1.8 13.7-4.8l-6.6-5c-1.8 1.2-4.1 2-7.1 2-5.4 0-10-3.7-11.6-8.6h-6.8v5.2A20.7 20.7 0 0 0 24 44Z"/><path fill="#EA4335" d="M12.4 27.6a12.4 12.4 0 0 1 0-7.2v-5.2H5.6a20 20 0 0 0 0 17.6l6.8-5.2Z"/><path fill="#4285F4" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9C34.2 5.9 29.6 4 24 4A20.7 20.7 0 0 0 5.6 15.2l6.8 5.2C14 15.7 18.6 12 24 12Z"/></svg> }
function FacebookMark() { return <svg viewBox="0 0 32 32" width="23" height="23" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#1877F2"/><path fill="#fff" d="M18.2 27V17.3h3.3l.5-3.8h-3.8v-2.4c0-1.1.3-1.9 1.9-1.9h2V5.8c-.4-.1-1.6-.2-3-.2-3 0-5 1.8-5 5.2v2.8h-3.3v3.8H14V27h4.2Z"/></svg> }

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
