import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

import { auth, db } from "../lib/firebaseClient";
import {
  decryptPrivateKey,
  encryptPrivateKey,
  generateUserKeyPair,
} from "../lib/cryptoHelpers";

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const [privateKey, setPrivateKey] = useState(null);
  const [encryptedPrivateKey, setEncryptedPrivateKey] = useState(null);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [loading, setLoading] = useState(true);
  const privateKeyRef = useRef(null);

  useEffect(() => {
    privateKeyRef.current = privateKey;
  }, [privateKey]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPublicKey(null);
        setPrivateKey(null);
        setEncryptedPrivateKey(null);
        setNeedsUnlock(false);
        setLoading(false);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", user.uid));
        if (snapshot.exists()) {
          const data = snapshot.data();
          setProfile({ displayName: data.displayName, email: data.email, photoURL: data.photoURL });
          setPublicKey(data.publicKey);
          setEncryptedPrivateKey(data.encryptedPrivateKey);
          setNeedsUnlock(!privateKeyRef.current);
        }
      } catch (error) {
        console.error("Failed to load user profile:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const register = async ({ email, password, displayName }) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });

    const keyPair = await generateUserKeyPair();
    const securedPrivateKey = await encryptPrivateKey(keyPair.privateKey, password);

    await setDoc(
      doc(db, "users", credential.user.uid),
      {
        email,
        displayName,
        publicKey: keyPair.publicKey,
        encryptedPrivateKey: securedPrivateKey,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );

    setPrivateKey(keyPair.privateKey);
    setPublicKey(keyPair.publicKey);
    setEncryptedPrivateKey(securedPrivateKey);
    setNeedsUnlock(false);

    return credential.user;
  };

  const login = async ({ email, password }) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const snapshot = await getDoc(doc(db, "users", credential.user.uid));
    if (!snapshot.exists()) {
      throw new Error("User profile missing - contact the host");
    }
    const data = snapshot.data();
    const unlockedKey = await decryptPrivateKey(data.encryptedPrivateKey, password);
    setPrivateKey(unlockedKey);
    setPublicKey(data.publicKey);
    setEncryptedPrivateKey(data.encryptedPrivateKey);
    setNeedsUnlock(false);
    return credential.user;
  };

  const unlockPrivateKeyWithPassword = async (password) => {
    if (!encryptedPrivateKey) throw new Error("No encrypted key available to unlock");
    const unlockedKey = await decryptPrivateKey(encryptedPrivateKey, password);
    setPrivateKey(unlockedKey);
    setNeedsUnlock(false);
    return unlockedKey;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = useMemo(
    () => ({
      user: firebaseUser,
      profile,
      loading,
      publicKey,
      privateKey,
      encryptedPrivateKey,
      needsUnlock,
      actions: {
        register,
        login,
        unlockPrivateKeyWithPassword,
        logout,
      },
    }),
    [firebaseUser, profile, loading, publicKey, privateKey, encryptedPrivateKey, needsUnlock]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}