import React, { useState } from 'react';
import {
  PanelLeft,
  Sun,
  Moon,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Compass,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z"
      />
    </svg>
  );
}

export default function AuthPage({ theme = 'noir', onChangeTheme, onAuthenticate }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const isSignup = authMode === 'signup';

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (isSignup && !name.trim()) {
      setError('Please enter your name to create an account.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    onAuthenticate({
      mode: 'authenticated',
      provider: 'email',
      name: isSignup ? name.trim() : trimmedEmail.split('@')[0],
      email: trimmedEmail,
    });
  };

  const handleOAuth = (provider) => {
    setError('');
    const label = provider === 'google' ? 'Google User' : 'GitHub Developer';
    onAuthenticate({
      mode: 'authenticated',
      provider,
      name: label,
      email: provider === 'google' ? 'google-account@skilldock.local' : 'github-account@skilldock.local',
    });
  };

  const handleGuest = () => {
    setError('');
    onAuthenticate({
      mode: 'guest',
      provider: 'guest',
      name: 'Guest',
      email: '',
    });
  };

  return (
    <div className="relative z-10 min-h-screen w-full bg-porcelain/70 text-graphite flex flex-col">
      {/* Top Bar */}
      <header className="w-full px-4 sm:px-8 py-4 flex items-center justify-between border-b border-hairline bg-surface/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-primary text-on-primary flex items-center justify-center editorial-shadow">
            <PanelLeft className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-label text-label-lg text-graphite">SkillDock</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            const nextTheme = theme === 'noir' ? 'porcelain' : 'noir';
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX || rect.left + rect.width / 2;
            const y = e.clientY || rect.top + rect.height / 2;
            onChangeTheme?.(nextTheme, { x, y });
          }}
          aria-label={theme === 'noir' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'noir' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite transition-colors duration-quiet-snap"
        >
          {theme === 'noir' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span className="font-label text-label-md">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span className="font-label text-label-md">Dark</span>
            </>
          )}
        </button>
      </header>

      {/* Main Responsive Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Editorial Brand Panel */}
          <section className="lg:col-span-6 flex flex-col gap-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 self-center lg:self-start px-3 py-1 rounded-full bg-surface border border-hairline text-stone-grey font-label text-label-sm">
              <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>Universal AI Skill Manager</span>
            </div>

            <h1 className="font-display text-display-md sm:text-display-lg text-graphite">
              Every Agent. Every Skill. One Dock.
            </h1>

            <p className="font-body text-body-md text-stone-grey max-w-xl mx-auto lg:mx-0">
              Discover, inspect, author, and deploy agent skills across Antigravity, Claude Code, Cursor, Windsurf, and more from a single unified workspace.
            </p>

            <div className="hidden sm:grid grid-cols-2 gap-3 pt-2 max-w-xl mx-auto lg:mx-0">
              <div className="p-3.5 rounded-md bg-surface border border-hairline editorial-shadow text-left">
                <div className="flex items-center gap-2 font-label text-label-md text-graphite">
                  <Compass className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Home &amp; Explore</span>
                </div>
                <p className="font-body text-body-sm text-stone-grey mt-1">
                  Browse docked skills and curated libraries—even as a guest.
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-surface border border-hairline editorial-shadow text-left">
                <div className="flex items-center gap-2 font-label text-label-md text-graphite">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Full Studio Access</span>
                </div>
                <p className="font-body text-body-sm text-stone-grey mt-1">
                  Sign in to unlock Creator Studio, Git import, Sync &amp; Security.
                </p>
              </div>
            </div>
          </section>

          {/* Right Auth Card */}
          <section className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="bg-surface/90 backdrop-blur-md border border-hairline rounded-lg editorial-shadow p-5 sm:p-7">
              {/* Login / Signup Tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 p-1 rounded-md bg-surface-subtle border border-hairline mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isSignup}
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-2 rounded-sm font-label text-label-md transition-colors duration-quiet-snap ${
                    !isSignup
                      ? 'bg-surface text-graphite editorial-shadow'
                      : 'text-stone-grey hover:text-graphite'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSignup}
                  onClick={() => {
                    setAuthMode('signup');
                    setError('');
                  }}
                  className={`py-2 rounded-sm font-label text-label-md transition-colors duration-quiet-snap ${
                    isSignup
                      ? 'bg-surface text-graphite editorial-shadow'
                      : 'text-stone-grey hover:text-graphite'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <div className="mb-5">
                <h2 className="font-headline text-headline-lg text-graphite">
                  {isSignup ? 'Create your SkillDock account' : 'Welcome back'}
                </h2>
                <p className="font-body text-body-sm text-stone-grey mt-1">
                  {isSignup
                    ? 'Sign up with Google, GitHub, or email to unlock all workspaces.'
                    : 'Log in to manage agents, studio skills, and sync pipelines.'}
                </p>
              </div>

              {/* OAuth Providers: Google & GitHub */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOAuth('google')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded bg-surface-subtle border border-hairline hover:border-hairline-strong hover:bg-surface-hover text-graphite font-label text-label-md transition-colors duration-quiet-snap"
                >
                  <GoogleIcon />
                  <span>{isSignup ? 'Sign up with Google' : 'Google'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOAuth('github')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded bg-surface-subtle border border-hairline hover:border-hairline-strong hover:bg-surface-hover text-graphite font-label text-label-md transition-colors duration-quiet-snap"
                >
                  <GitHubIcon />
                  <span>{isSignup ? 'Sign up with GitHub' : 'GitHub'}</span>
                </button>
              </div>

              {/* Divider */}
              <div className="relative my-5 flex items-center">
                <div className="flex-1 border-t border-hairline" />
                <span className="px-3 font-label text-label-sm text-stone-muted uppercase">or</span>
                <div className="flex-1 border-t border-hairline" />
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
                {isSignup && (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-graphite">Full Name</span>
                    <div className="relative flex items-center">
                      <User className="w-4 h-4 text-stone-muted absolute left-3 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Rivera"
                        autoComplete="name"
                        className="w-full pl-9 pr-3 py-2 rounded bg-surface-subtle border border-hairline focus:border-primary focus:outline-none font-body text-body-md text-graphite placeholder:text-stone-muted"
                      />
                    </div>
                  </label>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-graphite">Email Address</span>
                  <div className="relative flex items-center">
                    <Mail className="w-4 h-4 text-stone-muted absolute left-3 pointer-events-none" aria-hidden="true" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full pl-9 pr-3 py-2 rounded bg-surface-subtle border border-hairline focus:border-primary focus:outline-none font-body text-body-md text-graphite placeholder:text-stone-muted"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-graphite">Password</span>
                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-stone-muted absolute left-3 pointer-events-none" aria-hidden="true" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      className="w-full pl-9 pr-10 py-2 rounded bg-surface-subtle border border-hairline focus:border-primary focus:outline-none font-body text-body-md text-graphite placeholder:text-stone-muted"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 text-stone-muted hover:text-graphite p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </label>

                {error && (
                  <p role="alert" className="font-body text-body-sm text-danger bg-danger-container/20 border border-danger/40 rounded px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:opacity-90 font-label text-label-md transition-opacity duration-quiet-snap"
                >
                  <span>{isSignup ? 'Create Account' : 'Log In'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {/* Guest Access */}
              <div className="mt-5 pt-4 border-t border-hairline flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleGuest}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite font-label text-label-md transition-colors duration-quiet-snap"
                >
                  <Compass className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>Visit as Guest</span>
                </button>
                <p className="text-center font-body text-body-sm text-stone-muted">
                  Guest mode includes <span className="text-graphite">Home</span> and <span className="text-graphite">Explore</span> sections only.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
