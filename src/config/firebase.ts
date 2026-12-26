export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
}

/**
 * Dán khối firebaseConfig lấy ở Firebase Console > Project settings > Your apps vào đây.
 * Các giá trị này chỉ định danh project, được phép công khai; dữ liệu được bảo vệ bằng firestore.rules.
 * Để null thì app chỉ lưu trên máy và ẩn phần đăng nhập.
 */
export const FIREBASE_CONFIG: FirebaseConfig | null = {
  apiKey: "AIzaSyA71LsCv6_iWomWa3vAvCH8eNUciUr1jKc",
  authDomain: "web-learn-rust.firebaseapp.com",
  projectId: "web-learn-rust",
  storageBucket: "web-learn-rust.firebasestorage.app",
  messagingSenderId: "826196231915",
  appId: "1:826196231915:web:f83c0363e2bbc6ef3160ae"
};
