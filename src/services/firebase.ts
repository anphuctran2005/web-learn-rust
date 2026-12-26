import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite';
import type { FirebaseConfig } from '../config/firebase';
import type { CloudStore } from '../types';
import { SyncError } from './cloudSync';
import { normalizeProgress } from './progress';

export interface CloudUser {
  uid: string;
  email: string;
}

export interface CloudClient {
  /** Trả null nếu người dùng tự đóng cửa sổ, hoặc thông báo lỗi. */
  signIn: () => Promise<string | null>;
  signOut: () => Promise<void>;
  storeFor: (uid: string) => CloudStore;
}

function describeSignIn(error: unknown): string | null {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ đăng nhập. Cho phép popup rồi thử lại.';
    case 'auth/unauthorized-domain':
      return `Tên miền ${window.location.hostname} chưa được phép. Thêm vào Firebase > Authentication > Settings > Authorized domains.`;
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Chưa bật đăng nhập Google trong Firebase > Authentication > Sign-in method.';
    case 'auth/network-request-failed':
      return 'Không kết nối được máy chủ đăng nhập. Kiểm tra mạng rồi thử lại.';
    default:
      return `Đăng nhập không thành công${code ? ` (${code})` : ''}.`;
  }
}

export function connectFirebase(config: FirebaseConfig, onUser: (user: CloudUser | null) => void): CloudClient {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  auth.languageCode = 'vi';
  onAuthStateChanged(auth, (user) => onUser(user && { uid: user.uid, email: user.email ?? 'Tài khoản Google' }));

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  return {
    signIn: async () => {
      try {
        await signInWithPopup(auth, provider);
        return null;
      } catch (error) {
        return describeSignIn(error);
      }
    },
    signOut: () => signOut(auth),
    storeFor: (uid) => {
      const ref = doc(db, 'progress', uid);
      return {
        read: async () => {
          const snapshot = await getDoc(ref);
          if (!snapshot.exists()) return null;
          const { revision, data } = snapshot.data();
          try {
            if (typeof revision !== 'number') throw new Error('revision');
            return { revision, progress: normalizeProgress(JSON.parse(String(data))) };
          } catch {
            throw new SyncError('Dữ liệu trên tài khoản không đọc được nên đã dừng để tránh ghi đè.');
          }
        },
        // Transaction: máy chủ từ chối nếu có máy khác ghi xen giữa lúc kiểm tra và lúc ghi.
        write: (progress, expected) =>
          runTransaction(db, async (transaction) => {
            const snapshot = await transaction.get(ref);
            const current: unknown = snapshot.exists() ? snapshot.get('revision') : null;
            if (current !== expected) return null;
            const revision = (expected ?? 0) + 1;
            transaction.set(ref, { revision, data: JSON.stringify(progress), updatedAt: serverTimestamp() });
            return revision;
          }),
      };
    },
  };
}
