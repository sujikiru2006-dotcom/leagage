import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: 'AIzaSyCOHVwus6Hkeg_jZNbe9EbZ1QJT104CGMg',
  authDomain: 'auqa-guard.firebaseapp.com',
  projectId: 'auqa-guard',
  storageBucket: 'auqa-guard.firebasestorage.app',
  messagingSenderId: '1006990519366',
  appId: '1:1006990519366:web:f0b56441266674b15aee47',
  measurementId: 'G-7FEC8Z5Q2G',
};

const app = initializeApp(firebaseConfig);

let analyticsPromise = Promise.resolve(null);

if (typeof window !== 'undefined') {
  analyticsPromise = isSupported().then((supported) => (
    supported ? getAnalytics(app) : null
  ));
}

export { app, analyticsPromise };
