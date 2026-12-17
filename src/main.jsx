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
    setConfirmPassword('');
  }
  function explainError() {
    setNotice({ type: 'error', text: mode === 'signup' ? 'Inscription impossible pour le moment. Vérifiez les informations et réessayez.' : 'Connexion impossible. Vérifiez vos informations et réessayez.' });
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
    <img className="backdrop" src="/images/aupairworld-mada-login.webp" alt="" fetchPriority="high" />
    <section className="image-frame" aria-label="Connexion AuPairworld-Mada">
      <h1 className="sr-only">AuPairworld-Mada — {title}</h1>
      <p className="sr-only">Explore • Partage • Grandis. Connectez-vous à votre espace sécurisé.</p>
      {mode !== 'login' && <div className="mode-copy" aria-live="polite">
        <h2>{mode === 'reset' ? 'Mot de passe oublié ?' : mode === 'newPassword' ? 'Nouveau mot de passe' : 'Créer un compte'}</h2>
        <p>{mode === 'reset' ? 'Nous vous enverrons un lien de réinitialisation.' : mode === 'newPassword' ? 'Choisissez un mot de passe sécurisé.' : 'Rejoignez notre communauté.'}</p>
      </div>}
      <form className="photo-form" onSubmit={submit} noValidate>
        {mode !== 'newPassword' ? <>
          <label className="sr-only" htmlFor="email">Adresse e-mail</label>
          <div className={`input-hitbox email-hitbox ${emailIssue ? 'invalid' : ''}`}>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="Adresse e-mail" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required aria-invalid={Boolean(emailIssue)} aria-describedby={emailIssue ? 'email-error' : undefined}/>
          </div>
          {emailIssue && <div className="inline-validation" id="email-error">{emailIssue}</div>}
        </> : <>
          <label className="sr-only" htmlFor="password">Nouveau mot de passe</label>
          <div className="input-hitbox email-hitbox new-password-hitbox"><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Nouveau mot de passe" value={password} onChange={e => setPassword(e.target.value)} minLength={8} maxLength={128} required /></div>
        </>}

        {mode !== 'reset' && <>
          {mode === 'newPassword' ? <>
            <label className="sr-only" htmlFor="confirm-password">Confirmer le nouveau mot de passe</label>
            <div className="input-hitbox password-hitbox confirm-hitbox"><input id="confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirmer le mot de passe" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} maxLength={128} required/><button className="eye-hitbox" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}>{showPassword && <Icon name="eye" size={26}/>}</button></div>
          </> : <>
            <label className="sr-only" htmlFor="password">Mot de passe</label>
            <div className="input-hitbox password-hitbox">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)} minLength={mode === 'signup' ? 8 : 1} maxLength={128} required />
              <button className="eye-hitbox" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{showPassword && <Icon name="eye" size={26}/>}</button>
            </div>
          </>}
        </>}
        {mode === 'reset' && <div className="replacement-field" aria-hidden="true">Le lien sera envoyé par e-mail</div>}

        {notice && <div className={`photo-notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.text}</div>}
        <button className={`image-submit ${mode !== 'login' || busy ? 'show-submit-label' : ''}`} type="submit" disabled={busy || (mode === 'signup' && !canSignUp)} aria-label={mode === 'reset' ? 'Envoyer le lien de réinitialisation' : mode === 'signup' ? 'Créer mon compte' : mode === 'newPassword' ? 'Enregistrer le nouveau mot de passe' : 'Se connecter'}>
          {busy ? <><span className="spinner"/> Traitement…</> : mode === 'login' ? <span className="sr-only">Se connecter</span> : mode === 'reset' ? 'Envoyer le lien' : mode === 'signup' ? 'Créer mon compte' : 'Enregistrer le mot de passe'}
        </button>
      </form>

      {mode === 'login' ? <button className="forgot-hitbox" type="button" onClick={() => changeMode('reset')} aria-label="Mot de passe oublié ?"><span className="sr-only">Mot de passe oublié ?</span></button> : <button className="forgot-hitbox visible-link" type="button" onClick={() => changeMode('login')}><Icon name="back" size={18}/> Retour à la connexion</button>}

      {mode === 'login' && providers.map(provider => <button key={provider} className={`provider-hitbox ${provider}`} type="button" disabled={busy} onClick={() => oauth(provider)} aria-label={`Continuer avec ${provider === 'google' ? 'Google' : 'Facebook'}`} />)}
      {mode === 'login' && canSignUp && <button className="signup-hitbox" type="button" onClick={() => changeMode('signup')} aria-label="S’inscrire"><span className="sr-only">S’inscrire</span></button>}
    </section>
  </main>;
}


createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
