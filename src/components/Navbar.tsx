import { useState } from 'react';
import type { UserProfile, ViewKey } from '../types';

interface NavbarProps {
  activeView: ViewKey;
  user: UserProfile | null;
  onNavigate: (view: ViewKey) => void;
  onLogout: () => void;
}

export function Navbar({ activeView, user, onNavigate, onLogout }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { key: ViewKey; label: string }[] = [
    { key: 'main', label: '홈' },
    { key: 'chatbot', label: '챗봇 상담' },
    { key: 'user-management', label: '회원정보 관리' },
  ];

  const handleNav = (view: ViewKey) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-6xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-lg">
        <button
          type="button"
          onClick={() => handleNav('main')}
          className="flex items-center gap-gutter-sm text-light-on-surface hover:opacity-80 transition-opacity duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-lg text-light-on-surface" aria-hidden="true">
            menu_book
          </span>
          <span className="font-headline text-title-lg">배움터 AI</span>
        </button>

        <nav aria-label="주요 메뉴" className="hidden md:flex items-center gap-gutter-lg">
          {navItems.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'font-label text-label-lg bg-light-inverse-surface text-light-inverse-on-surface px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer'
                    : 'font-label text-label-lg text-light-on-surface hover:underline underline-offset-4 py-1.5 whitespace-nowrap shrink-0 cursor-pointer'
                }
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav('user-management')}
                className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg max-w-[140px] truncate">{user.name} 님</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-secondary text-light-on-secondary border border-light-outline hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-opacity duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg">로그아웃</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNav('login')}
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg">로그인</span>
              </button>
              <button
                type="button"
                onClick={() => handleNav('signup')}
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-primary text-light-on-primary border border-light-outline hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-opacity duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg">회원가입</span>
              </button>
            </>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="모바일 메뉴"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-low px-page-margin py-gutter-md flex flex-col gap-gutter-sm"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'text-left font-label text-label-lg bg-light-inverse-surface text-light-inverse-on-surface px-4 py-2.5 rounded-full cursor-pointer'
                    : 'text-left font-label text-label-lg text-light-on-surface px-4 py-2.5 rounded hover:bg-light-surface-container cursor-pointer'
                }
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
