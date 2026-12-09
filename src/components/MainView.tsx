import type { UserProfile, ViewKey } from '../types';

interface MainViewProps {
  user: UserProfile | null;
  onNavigate: (view: ViewKey) => void;
}

export function MainView({ user, onNavigate }: MainViewProps) {
  return (
    <main className="flex-1 flex items-center">
      <div className="max-w-6xl mx-auto w-full px-page-margin py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Left: Service Introduction & Primary Access Point */}
          <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
            <span className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-light-secondary border border-light-outline text-light-on-secondary font-label text-label-md">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                forum
              </span>
              학습 상담 전용 챗봇 서비스
            </span>

            <h1 className="hero-display-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
              학습 고민이 생길 때,
              <br />
              바로 묻고 답을 찾는 상담 챗봇
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-balance">
              파이썬 공부 계획 수립부터 과목별 학습 방법, 진도 점검까지 대화를 통해 차근차근 정리할 수
              있습니다. 지금 바로 챗봇과 학습 상담을 시작해 보세요.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigate('chatbot')}
                className="uiverse-chitchat-btn rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span className="uiverse-chitchat-label">학습 상담 시작하기</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => onNavigate('user-management')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3.5 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="font-label text-label-lg">내 회원정보 관리</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3.5 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-outline transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="font-label text-label-lg">기존 회원 로그인</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Sample Consultation Preview Card */}
          <div className="lg:col-span-5">
            <article className="neo-card-shadow rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant">
                <div className="flex items-center gap-gutter-sm">
                  <span className="w-8 h-8 rounded-full bg-light-surface-variant border border-light-outline text-light-on-surface inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      smart_toy
                    </span>
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    학습 상담 대화 예시
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary border border-light-outline font-label text-label-md text-light-on-secondary whitespace-nowrap shrink-0">
                  상담 가능
                </span>
              </header>

              <div className="flex flex-col gap-gutter-md">
                <div className="self-end max-w-xs rounded-md bg-light-primary border border-light-outline text-light-on-primary px-gutter-md py-3">
                  <p className="font-body text-body-md">
                    시험까지 3주 남았는데, 과목별 복습 순서를 어떻게 정하면 좋을까요?
                  </p>
                </div>

                <div className="self-start max-w-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface px-gutter-md py-3">
                  <p className="font-body text-body-md text-balance">
                    남은 기간을 1주차 개념 정리, 2주차 기출 문제 풀이, 3주차 오답 복습으로 나누어
                    진행하는 방법을 추천합니다. 현재 가장 부담이 큰 과목부터 말씀해 주시겠어요?
                  </p>
                </div>
              </div>

              <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  바로 질문을 입력해 보세요
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('chatbot')}
                  className="font-label text-label-lg text-light-on-surface underline decoration-2 underline-offset-4 hover:opacity-80 inline-flex items-center gap-gutter-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  상담창 열기
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </footer>
            </article>
          </div>
        </div>
      </div>
    </main>
  );
}
