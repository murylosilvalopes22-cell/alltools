import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

const AuthContext = createContext();

const getCachedUserDoc = (uid) => {
  try {
    const raw = localStorage.getItem(`suporte_user_doc_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setCachedUserDoc = (uid, data) => {
  try {
    if (data) {
      localStorage.setItem(`suporte_user_doc_${uid}`, JSON.stringify(data));
    } else {
      localStorage.removeItem(`suporte_user_doc_${uid}`);
    }
  } catch {
    // ignore storage errors
  }
};

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeDoc = null;
    const safetyTimeout = setTimeout(() => {
      setLoading(false);
    }, 10000);

    const finishLoading = () => {
      clearTimeout(safetyTimeout);
      setLoading(false);
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = null;
      }

      setCurrentUser(user);

      if (user) {
        const cached = getCachedUserDoc(user.uid);
        if (cached) {
          setUserData(cached);
          finishLoading();
        }

        // Listen to user document for real-time role updates
        const userDocRef = doc(db, 'usuarios_aprovados', user.uid);
        unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const fresh = docSnap.data();
            setUserData(fresh);
            setCachedUserDoc(user.uid, fresh);
          } else {
            setUserData(null);
            setCachedUserDoc(user.uid, null);
          }
          finishLoading();
        }, (error) => {
          console.error("Error fetching user data:", error);
          finishLoading();
        });
      } else {
        setUserData(null);
        finishLoading();
      }
    });

    return () => {
      clearTimeout(safetyTimeout);
      unsubscribe();
      if (unsubscribeDoc) {
        unsubscribeDoc();
      }
    };
  }, []);

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email, password, name) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Create the user document with pending status
    await setDoc(doc(db, 'usuarios_aprovados', user.uid), {
      nome: name,
      email: email,
      status: 'pendente', // can be 'pendente', 'aprovado'
      createdAt: new Date().getTime()
    });
    
    return userCredential;
  };

  const logout = () => {
    if (auth.currentUser?.uid) {
      setCachedUserDoc(auth.currentUser.uid, null);
    }
    return signOut(auth);
  };

  const value = {
    currentUser,
    userData,
    loading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div
          style={{
            minHeight: '100vh',
            width: '100vw',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#090d16',
            color: '#94a3b8',
            fontFamily: '"Space Grotesk", system-ui, sans-serif',
            fontSize: '0.95rem'
          }}
        >
          Conectando ao portal...
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
