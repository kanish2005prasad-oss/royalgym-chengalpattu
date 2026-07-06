import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyBMyv_Io8TNW-et6HBicOir9ZJfk_Z6chQ",
  authDomain: "royalgym-chengalpattu.firebaseapp.com",
  projectId: "royalgym-chengalpattu",
  storageBucket: "royalgym-chengalpattu.firebasestorage.app",
  messagingSenderId: "656135250129",
  appId: "1:656135250129:web:b410a99d748cdbe988e5f0",
  measurementId: "G-92D06FNYX5"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
