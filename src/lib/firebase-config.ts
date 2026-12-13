// Настройки проекта Firebase (не секрет: веб-ключ Firebase публичный, защиту дают правила Firestore).
// Пока apiKey пустой, вход и регистрация на сайте выключены, а тесты работают как раньше.
const real = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
// Для локальной проверки: PUBLIC_FB_EMULATOR=1 npm run build — сайт работает с эмуляторами Firebase.
export const emulator = !!import.meta.env.PUBLIC_FB_EMULATOR;
export const firebaseConfig = emulator ? { ...real, apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-fizika' } : real;
export const authEnabled = !!firebaseConfig.apiKey;
