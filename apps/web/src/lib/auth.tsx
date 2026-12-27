import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider, type User,
  createUserWithEmailAndPassword, onAuthStateChanged, sendEmailVerification, signInWithEmailAndPassword,
  signInWithPopup, signOut as firebaseSignOut,
} from 'firebase/auth';

import type { Language } from './catalog';
import { auth } from './firebase';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  signUpWithEmail: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, current => {
    setUser(current);
    setLoading(false);
  }), []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    signInWithGoogle: async () => (await signInWithPopup(auth, new GoogleAuthProvider())).user,
    signInWithEmail: async (email, password) => (await signInWithEmailAndPassword(auth, email, password)).user,
    signUpWithEmail: async (email, password) => (await createUserWithEmailAndPassword(auth, email, password)).user,
    signOut: () => firebaseSignOut(auth),
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Emails the "confirm your address" link, in the language of the site. */
export function sendVerification(user: User, language: Language) {
  auth.languageCode = language;
  return sendEmailVerification(user);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
