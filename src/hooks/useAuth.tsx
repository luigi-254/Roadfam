import React, { useState, useEffect, createContext, useContext } from 'react';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db, signInWithGoogle } from '../lib/firebase';

interface VehicleDetails {
  make: string;
  model: string;
  year: string;
  plate: string;
  photoUrl?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'driver' | 'mechanic' | 'tor_driver';
  status: 'online' | 'offline' | 'busy';
  isAdmin?: boolean;
  currentLocation?: { lat: number; lng: number };
  rating?: number;
  totalJobs?: number;
  vehicle?: VehicleDetails;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  setRole: (role: 'driver' | 'mechanic' | 'tor_driver') => Promise<void>;
  updateLocation: (lat: number, lng: number) => Promise<void>;
  updateVehicle: (vehicle: VehicleDetails) => Promise<void>;
  updateStatus: (status: 'online' | 'offline' | 'busy') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const docRef = doc(db, 'users', firebaseUser.uid);
        const unsubProfile = onSnapshot(docRef, (snapshot) => {
          if (snapshot.exists()) {
            setProfile(snapshot.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Profile synchronization failed:", error);
          setLoading(false);
        });
        return () => {
          unsubProfile();
        };
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    await signInWithGoogle();
  };

  const signOut = async () => {
    await auth.signOut();
  };

  const setRole = async (role: 'driver' | 'mechanic' | 'tor_driver') => {
    if (!user) return;
    const profileData = {
      uid: user.uid,
      email: user.email || '',
      name: user.displayName || 'User',
      role,
      status: 'online',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(doc(db, 'users', user.uid), profileData);
  };

  const updateLocation = async (lat: number, lng: number) => {
    if (!user || !profile) return;
    await setDoc(doc(db, 'users', user.uid), {
      currentLocation: { lat, lng },
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const updateVehicle = async (vehicle: VehicleDetails) => {
    if (!user || !profile) return;
    await setDoc(doc(db, 'users', user.uid), {
      vehicle,
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const updateStatus = async (status: 'online' | 'offline' | 'busy') => {
    if (!user || !profile) return;
    await setDoc(doc(db, 'users', user.uid), {
      status,
      updatedAt: serverTimestamp()
    }, { merge: true });
  };

  const ADMIN_EMAILS = ['pruittsarah03@gmail.com', 'wildhommy@gmail.com', 'jkemboi744@gmail.com'];
  const isAdmin = !!user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase());

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, loading, signIn, signOut, setRole, updateLocation, updateVehicle, updateStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
