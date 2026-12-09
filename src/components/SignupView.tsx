import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  auth,
  clearPendingSignupName,
  ensureUserProfileDoc,
  formatFirebaseAuthError,
  googleProvider,
  setPendingSignupName,
} from '../firebase';
import type { UserProfile, ViewKey } from '../types';

interface SignupViewProps {
  onSignupSuccess: (user: UserProfile) => void;
  onNavigate: (view: ViewKey) => void;
}

export function SignupView({ onSignupSuccess, onNavigate }: SignupViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length > 60) {
      setErrorMessage('이름은 1~60자 이내로 입력해 주세요.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 160) {
      setErrorMessage('올바른 이메일 주소를 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setErrorMessage('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('비밀번호는 6자 이상으로 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    setPendingSignupName(trimmedEmail, trimmedName);
    try {
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      await updateProfile(cred.user, { displayName: trimmedName });
      const profile = await ensureUserProfileDoc(cred.user, 'password', trimmedName);
      onSignupSuccess(profile);
    } catch (err) {
      clearPendingSignupName(trimmedEmail);
      setErrorMessage(formatFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setErrorMessage(null);
    setIsGoogleSubmitting(true);

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfileDoc(cred.user, 'google');
      onSignupSuccess(profile);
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
            회원가입
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-balance">
            새 계정을 만들고 학습 상담 챗봇을 이용해 보세요.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">이름</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="이름을 입력해 주세요"
              autoComplete="name"
              maxLength={60}
              required
              disabled={busy}
              className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
            />
          </label>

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
                maxLength={160}
                required
                disabled={busy}
                className="w-full pl-10 pr-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
              />
            </div>
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">비밀번호</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력해 주세요 (6자 이상)"
              autoComplete="new-password"
              required
              disabled={busy}
              className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">비밀번호 확인</span>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호를 한 번 더 입력해 주세요"
              autoComplete="new-password"
              required
              disabled={busy}
              className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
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
                {isSubmitting ? '가입 처리 중...' : '회원가입 완료'}
              </span>
            </button>

            <div className="flex items-center gap-gutter-sm">
              <span className="h-px flex-1 bg-light-outline-variant opacity-30" />
              <span className="font-label text-label-sm text-light-on-surface-variant">또는</span>
              <span className="h-px flex-1 bg-light-outline-variant opacity-30" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignup}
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
                {isGoogleSubmitting ? 'Google 연결 중...' : 'Google 계정으로 회원가입'}
              </span>
            </button>
          </div>
        </form>

        <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-center gap-gutter-sm">
          <span className="font-body text-body-md text-light-on-surface-variant">
            이미 계정이 있으신가요?
          </span>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-label text-label-lg text-light-on-surface underline decoration-2 underline-offset-4 hover:opacity-80 cursor-pointer"
          >
            로그인
          </button>
        </footer>
      </article>
    </main>
  );
}
