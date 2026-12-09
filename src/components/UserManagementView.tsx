import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  auth,
  deleteUserAccountAndData,
  formatFirebaseAuthError,
  updateUserProfileDoc,
} from '../firebase';
import type { UserProfile, ViewKey } from '../types';

interface UserManagementViewProps {
  user: UserProfile | null;
  onUserUpdated: (updated: UserProfile) => void;
  onAccountDeleted: () => void;
  onNavigate: (view: ViewKey) => void;
}

export function UserManagementView({
  user,
  onUserUpdated,
  onAccountDeleted,
  onNavigate,
}: UserManagementViewProps) {
  const [name, setName] = useState(user?.name ?? '김서연');
  const [email, setEmail] = useState(user?.email ?? 'seoyeon.kim@learning.kr');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    } else {
      setName('김서연');
      setEmail('seoyeon.kim@learning.kr');
    }
    setFeedback(null);
  }, [user]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    if (!user || !auth.currentUser) {
      setFeedback({
        type: 'error',
        text: '회원정보를 수정하려면 먼저 로그인하거나 회원가입을 진행해 주세요.',
      });
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || trimmedName.length > 60) {
      setFeedback({ type: 'error', text: '이름은 1~60자 이내로 입력해 주세요.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 160) {
      setFeedback({ type: 'error', text: '올바른 이메일 주소를 입력해 주세요.' });
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateUserProfileDoc(auth.currentUser, {
        name: trimmedName,
        email: trimmedEmail,
      });
      onUserUpdated(updated);
      setFeedback({ type: 'success', text: '회원정보가 성공적으로 저장되었습니다.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : '회원정보 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenDelete = () => {
    setFeedback(null);
    if (!user || !auth.currentUser) {
      setFeedback({
        type: 'error',
        text: '계정 탈퇴를 진행하려면 먼저 로그인해 주세요.',
      });
      return;
    }
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!auth.currentUser || isDeleting) return;
    setIsDeleting(true);
    setFeedback(null);

    try {
      await deleteUserAccountAndData(auth.currentUser);
      setShowDeleteModal(false);
      onAccountDeleted();
    } catch (err) {
      setShowDeleteModal(false);
      setFeedback({
        type: 'error',
        text: formatFirebaseAuthError(err),
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="flex-1 max-w-2xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <header className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
          회원정보 관리
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          등록된 계정 정보를 확인하고 관리할 수 있습니다.
        </p>
      </header>

      {!user && (
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-light-on-surface">
            현재 체험 미리보기 상태입니다. 로그인 후 실제 계정 정보를 수정하거나 탈퇴할 수 있습니다.
          </p>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-gutter-md py-2 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container whitespace-nowrap shrink-0 cursor-pointer"
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary border border-light-outline font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              회원가입
            </button>
          </div>
        </div>
      )}

      <article className="neo-card-shadow rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="pb-gutter-md border-b border-light-outline-variant flex items-center gap-gutter-md">
          <span className="w-12 h-12 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary inline-flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              person
            </span>
          </span>
          <div className="flex flex-col">
            <h2 className="font-title text-title-lg text-light-on-surface">기본 회원 정보</h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance">
              서비스 이용에 사용되는 계정 정보입니다.
            </p>
          </div>
        </header>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">이름</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
              className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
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
                inputMode="email"
                maxLength={160}
                required
                className="w-full pl-10 pr-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change ease-state-change"
              />
            </div>
          </label>

          {feedback && (
            <div
              role="status"
              className={
                feedback.type === 'success'
                  ? 'rounded border border-light-outline bg-light-primary-container text-light-on-primary-container px-gutter-md py-2.5 font-body text-body-md'
                  : 'rounded border border-light-error bg-light-error-container text-light-on-error-container px-gutter-md py-2.5 font-body text-body-md'
              }
            >
              {feedback.text}
            </div>
          )}

          <div className="pt-gutter-sm flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-primary text-light-on-primary border border-light-outline hover:opacity-90 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-opacity duration-state-change ease-state-change whitespace-nowrap cursor-pointer"
            >
              <span className="font-label text-label-lg">
                {isSaving ? '저장 중...' : '정보 저장'}
              </span>
            </button>
          </div>
        </form>
      </article>

      <article className="rounded-md border border-light-error bg-light-surface-container-low p-gutter-xl flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-lg text-light-error">계정 탈퇴</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            서비스 탈퇴를 원하실 경우 아래 버튼을 통해 계정 탈퇴를 진행할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenDelete}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-error bg-light-error-container text-light-on-error-container hover:bg-light-error hover:text-light-on-error focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error transition-colors duration-state-change ease-state-change shrink-0 whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            delete_forever
          </span>
          <span className="font-label text-label-lg">계정 탈퇴</span>
        </button>
      </article>

      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-page-margin"
        >
          <div className="neo-card-shadow w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 id="delete-modal-title" className="font-title text-title-lg text-light-error">
                계정 탈퇴 확인
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                정말 계정을 탈퇴하시겠습니까? 탈퇴하시면 저장된 회원정보와 상담 내역이 모두
                삭제되며 복구할 수 없습니다.
              </p>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-gutter-md py-2 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-gutter-md py-2 rounded border border-light-error bg-light-error text-light-on-error font-label text-label-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? '탈퇴 처리 중...' : '탈퇴 확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
