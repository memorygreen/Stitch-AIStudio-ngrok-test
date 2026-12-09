import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  updateProfile,
  deleteUser,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { ChatMessage, UserProfile } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일 주소입니다. 로그인을 진행해 주세요.';
    case 'auth/invalid-email':
      return '올바른 이메일 주소 형식이 아닙니다.';
    case 'auth/weak-password':
      return '비밀번호는 6자 이상으로 입력해 주세요.';
    case 'auth/operation-not-allowed':
      return 'Firebase 콘솔(Authentication > Sign-in method)에서 이메일/비밀번호 로그인을 활성화해 주세요. Google 로그인은 바로 이용 가능합니다.';
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.';
    case 'auth/unauthorized-domain':
      return '현재 도메인이 Firebase 승인 도메인에 등록되지 않았습니다.';
    case 'auth/too-many-requests':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 다시 로그인한 후 계정 탈퇴를 진행해 주세요.';
    default: {
      if (error instanceof Error) {
        if (error.message.startsWith('{') && error.message.includes('"operationType"')) {
          return '데이터를 처리하는 중 권한 오류가 발생했습니다. 다시 로그인해 주세요.';
        }
        return error.message;
      }
      return '인증 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
    }
  }
}

function sanitizeDisplayName(rawName: string | null | undefined, email: string): string {
  const trimmed = (rawName ?? '').trim();
  if (trimmed.length >= 1) {
    return trimmed.slice(0, 60);
  }
  const emailPrefix = email.split('@')[0]?.trim() || '학습자';
  return emailPrefix.slice(0, 60);
}

function toIsoString(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

const inFlightProfileEnsure = new Map<string, Promise<UserProfile>>();
const pendingSignupNames = new Map<string, string>();

export function setPendingSignupName(email: string, name: string): void {
  pendingSignupNames.set(email.trim().toLowerCase(), name.trim().slice(0, 60));
}

export function clearPendingSignupName(email: string): void {
  pendingSignupNames.delete(email.trim().toLowerCase());
}

export async function ensureUserProfileDoc(
  firebaseUser: FirebaseUser,
  providerHint?: 'password' | 'google',
  explicitName?: string,
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const existingPromise = inFlightProfileEnsure.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<UserProfile> => {
    const userDocRef = doc(db, 'users', uid);
    const path = `users/${uid}`;

    try {
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        const data = snap.data() as {
          uid: string;
          name: string;
          email: string;
          createdAt?: unknown;
        };
        return {
          id: data.uid,
          name: data.name,
          email: data.email,
          createdAt: toIsoString(data.createdAt),
        };
      }

      const email = (firebaseUser.email ?? '').trim().toLowerCase().slice(0, 160);
      const pendingName = pendingSignupNames.get(email);
      const name = sanitizeDisplayName(explicitName ?? pendingName ?? firebaseUser.displayName, email);
      pendingSignupNames.delete(email);

      const isGoogle =
        providerHint === 'google' ||
        firebaseUser.providerData.some((p) => p.providerId === 'google.com');

      await setDoc(userDocRef, {
        uid,
        name,
        email,
        provider: isGoogle ? 'google' : 'password',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id: uid,
        name,
        email,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      inFlightProfileEnsure.delete(uid);
    }
  })();

  inFlightProfileEnsure.set(uid, task);
  return task;
}

export async function updateUserProfileDoc(
  firebaseUser: FirebaseUser,
  updates: { name: string; email: string },
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const cleanName = updates.name.trim().slice(0, 60);
  const cleanEmail = updates.email.trim().toLowerCase().slice(0, 160);
  const path = `users/${uid}`;

  try {
    if (firebaseUser.displayName !== cleanName) {
      await updateProfile(firebaseUser, { displayName: cleanName });
    }
    await updateDoc(doc(db, 'users', uid), {
      name: cleanName,
      email: cleanEmail,
      updatedAt: serverTimestamp(),
    });
    return {
      id: uid,
      name: cleanName,
      email: cleanEmail,
      createdAt: firebaseUser.metadata.creationTime ?? new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserMessages(uid: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/messages`;
  try {
    const q = query(collection(db, 'users', uid, 'messages'), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    const items: (ChatMessage & { sortMs: number })[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as {
        id: string;
        role: 'user' | 'assistant';
        text: string;
        createdAt?: unknown;
      };
      const createdAtIso = toIsoString(data.createdAt);
      const sortMs =
        data.createdAt &&
        typeof data.createdAt === 'object' &&
        'toMillis' in data.createdAt &&
        typeof (data.createdAt as Timestamp).toMillis === 'function'
          ? (data.createdAt as Timestamp).toMillis()
          : Date.parse(createdAtIso);
      items.push({
        id: data.id || docSnap.id,
        role: data.role,
        text: data.text,
        createdAt: createdAtIso,
        sortMs,
      });
    });
    items.sort((a, b) => a.sortMs - b.sortMs);
    return items.map(({ id, role, text, createdAt }) => ({ id, role, text, createdAt }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveChatMessages(uid: string, messages: ChatMessage[]): Promise<void> {
  if (messages.length === 0) return;
  const path = `users/${uid}/messages`;
  try {
    const batch = writeBatch(db);
    for (const msg of messages) {
      const safeId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
      const ref = doc(db, 'users', uid, 'messages', safeId);
      batch.set(ref, {
        id: safeId,
        uid,
        role: msg.role,
        text: msg.text.slice(0, 4000),
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearUserMessages(uid: string): Promise<void> {
  const path = `users/${uid}/messages`;
  try {
    const q = query(collection(db, 'users', uid, 'messages'), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserAccountAndData(firebaseUser: FirebaseUser): Promise<void> {
  const uid = firebaseUser.uid;
  await clearUserMessages(uid);

  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }

  await deleteUser(firebaseUser);
}
