// Настройки проекта Firebase (не секрет: веб-ключ Firebase публичный, защиту дают правила Firestore).
// Если apiKey пустой, вход и регистрация на сайте выключены, а тесты работают как раньше.
const real = {
  apiKey: 'AIzaSyB1NcKISQJ3RVEawxEJvexS1lZmDH02g-E',
  authDomain: 'fizika-47642.firebaseapp.com',
  projectId: 'fizika-47642',
  storageBucket: 'fizika-47642.firebasestorage.app',
  messagingSenderId: '370851250077',
  appId: '1:370851250077:web:67c1f995ffb537eb25b974',
};
// Для локальной проверки: PUBLIC_FB_EMULATOR=1 npm run build — сайт работает с эмуляторами Firebase.
export const emulator = !!import.meta.env.PUBLIC_FB_EMULATOR;
export const firebaseConfig = emulator ? { ...real, apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-fizika' } : real;
export const authEnabled = !!firebaseConfig.apiKey;
