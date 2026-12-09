import { useState } from 'react';
import type { FormEvent } from 'react';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import {
  auth,
  ensureUserProfileDoc,
  formatFirebaseAuthError,
  googleProvider,
} from '../firebase';
import type { UserProfile, ViewKey } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile) => void;
  onNavigate: (view: ViewKey) => void;
}

export function LoginView({ onLoginSuccess, onNavigate }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profile = await ensureUserProfileDoc(cred.user, 'password');
      onLoginSuccess(profile);
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setIsGoogleSubmitting(true);

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfileDoc(cred.user, 'google');
      onLoginSuccess(profile);
    } catch (err) {
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const busy = isSubmitting || isGoogleSubmitting;

  return (
    <main className="flex-1 flex items-center justify-center px-page-margin py-section">
      <article className="neo-card-shadow w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            로그인
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-balance">
            계정에 로그인하여 학습 상담을 이어가세요.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">이메일</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-3 text-title-md text-light-on-surface-variant pointer-events-none"
              >
                mail
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                inputMode="email"
                autoComplete="email"
                required
                disabled={busy}
                className="w-full pl-10 pr-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary transition-colors duration-state-change ease-state-change"
              />
            </div>
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">비밀번호</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력해 주세요"
              autoComplete="current-password"
              required
              disabled={busy}
              className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-tertiary focus:ring-1 focus:ring-light-tertiary transition-colors duration-state-change ease-state-change"
            />
          </label>

          {errorMessage && (
            <div
              role="alert"
              className="rounded border border-light-error bg-light-error-container text-light-on-error-container px-gutter-md py-2.5 font-body text-body-md"
            >
              {errorMessage}
            </div>
          )}

          <div className="pt-gutter-sm flex flex-col gap-gutter-md">
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary border border-light-outline hover:opacity-90 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-opacity duration-state-change ease-state-change cursor-pointer"
            >
              <span className="font-label text-label-lg">
                {isSubmitting ? '로그인 중...' : '로그인'}
              </span>
            </button>

            <div className="flex items-center gap-gutter-sm">
              <span className="h-px flex-1 bg-light-outline-variant opacity-30" />
              <span className="font-label text-label-sm text-light-on-surface-variant">또는</span>
              <span className="h-px flex-1 bg-light-outline-variant opacity-30" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline hover:bg-light-surface-container-low disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span className="font-label text-label-lg whitespace-nowrap">
                {isGoogleSubmitting ? 'Google 연결 중...' : 'Google 계정으로 로그인'}
              </span>
            </button>
          </div>
        </form>

        <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-center gap-gutter-sm">
          <span className="font-body text-body-md text-light-on-surface-variant">
            아직 계정이 없으신가요?
          </span>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="font-label text-label-lg text-light-on-surface underline decoration-2 underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            회원가입
          </button>
        </footer>
      </article>
    </main>
  );
}
