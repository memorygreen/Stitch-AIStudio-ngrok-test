import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ChatbotView } from './components/ChatbotView';
import { LoginView } from './components/LoginView';
import { MainView } from './components/MainView';
import { Navbar } from './components/Navbar';
import { SignupView } from './components/SignupView';
import { UserManagementView } from './components/UserManagementView';
import {
  auth,
  clearUserMessages,
  ensureUserProfileDoc,
  loadUserMessages,
  saveChatMessages,
} from './firebase';
import type { ChatMessage, UserProfile, ViewKey } from './types';

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome-1',
    role: 'assistant',
    text: '안녕하세요! 학습 상담을 도와드리는 배움터 AI입니다. 현재 공부하고 계신 분야나 고민되는 학습 문제를 편하게 입력해 주세요.',
    createdAt: '2026-12-07T09:00:00.000Z',
  },
  {
    id: 'msg-sample-2',
    role: 'user',
    text: '하루에 공부 시간을 2시간 정도 확보할 수 있는데, 집중력이 오래 유지되지 않아서 고민입니다.',
    createdAt: '2026-12-07T09:01:00.000Z',
  },
  {
    id: 'msg-sample-3',
    role: 'assistant',
    text: '2시간을 한 번에 채우기보다 50분 집중 후 10분 휴식하는 2세트로 나누어 진행해 보시는 것을 권해드립니다. 주로 어떤 과목을 공부할 때 집중이 흐트러지시나요?',
    createdAt: '2026-12-07T09:01:30.000Z',
  },
];

const WELCOME_ONLY_MESSAGE: ChatMessage[] = [INITIAL_MESSAGES[0]];

export default function App() {
  const [activeView, setActiveView] = useState<ViewKey>('main');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setMessages(INITIAL_MESSAGES);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfileDoc(firebaseUser);
        setUser(profile);
        const savedMessages = await loadUserMessages(firebaseUser.uid);
        setMessages(savedMessages.length > 0 ? savedMessages : INITIAL_MESSAGES);
      } catch (err) {
        console.error('Failed to hydrate Firebase user state:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const handleNavigate = useCallback((view: ViewKey) => {
    setNotice(null);
    setActiveView(view);
    window.scrollTo(0, 0);
  }, []);

  const handleAuthSuccess = useCallback((profile: UserProfile) => {
    setUser(profile);
    setNotice(null);
    setActiveView('chatbot');
    window.scrollTo(0, 0);
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setMessages(INITIAL_MESSAGES);
    setNotice('로그아웃되었습니다.');
    setActiveView('main');
    window.scrollTo(0, 0);
  }, []);

  const handleAddMessages = useCallback(
    async (newMessages: ChatMessage[]) => {
      setMessages((prev) => [...prev, ...newMessages]);
      const uid = auth.currentUser?.uid;
      if (uid && authReady) {
        try {
          await saveChatMessages(uid, newMessages);
        } catch (err) {
          console.error('Failed to save chat messages to Firestore:', err);
        }
      }
    },
    [authReady],
  );

  const handleResetMessages = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (uid && authReady) {
      try {
        await clearUserMessages(uid);
      } catch (err) {
        console.error('Failed to clear Firestore messages:', err);
      }
    }
    setMessages(WELCOME_ONLY_MESSAGE);
  }, [authReady]);

  const handleAccountDeleted = useCallback(() => {
    setUser(null);
    setMessages(INITIAL_MESSAGES);
    setNotice('계정 탈퇴가 완료되었습니다.');
    setActiveView('main');
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body antialiased">
      <Navbar
        activeView={activeView}
        user={user}
        onNavigate={handleNavigate}
        onLogout={() => void handleLogout()}
      />

      {notice && (
        <div className="max-w-6xl mx-auto w-full px-page-margin pt-gutter-lg">
          <div
            role="status"
            className="rounded-md border border-light-outline bg-light-primary-container text-light-on-primary-container px-gutter-md py-3 flex items-center justify-between gap-gutter-md"
          >
            <span className="font-body text-body-md">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="알림 닫기"
              className="inline-flex items-center justify-center p-1 hover:opacity-70 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}

      {activeView === 'main' && <MainView user={user} onNavigate={handleNavigate} />}

      {activeView === 'chatbot' && (
        <ChatbotView
          messages={messages}
          onAddMessages={handleAddMessages}
          onResetMessages={handleResetMessages}
        />
      )}

      {activeView === 'user-management' && (
        <UserManagementView
          user={user}
          onUserUpdated={setUser}
          onAccountDeleted={handleAccountDeleted}
          onNavigate={handleNavigate}
        />
      )}

      {activeView === 'login' && (
        <LoginView onLoginSuccess={handleAuthSuccess} onNavigate={handleNavigate} />
      )}

      {activeView === 'signup' && (
        <SignupView onSignupSuccess={handleAuthSuccess} onNavigate={handleNavigate} />
      )}

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-6xl mx-auto px-page-margin py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md text-light-on-surface-variant">
            배움터 AI — 학습 상담 챗봇 웹 서비스
          </span>
        </div>
      </footer>
    </div>
  );
}
