import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { useAuth } from './useAuth';

export interface AssistanceRequest {
  id: string;
  driverId: string;
  mechanicId?: string;
  status: 'pending' | 'accepted' | 'en_route' | 'in_progress' | 'completed' | 'cancelled';
  category: 'engine' | 'tire' | 'accident' | 'battery' | 'fuel' | 'other';
  description: string;
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  createdAt: any;
  updatedAt?: any;
  estimatedEta?: number;
}

export function useRequests() {
  const { user, profile, isAdmin } = useAuth();
  const [activeRequest, setActiveRequest] = useState<AssistanceRequest | null>(null);
  const [pendingRequests, setPendingRequests] = useState<AssistanceRequest[]>([]);
  const [myRequests, setMyRequests] = useState<AssistanceRequest[]>([]);
  const [allRequests, setAllRequests] = useState<AssistanceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin: Listen to everything
  useEffect(() => {
    if (!user || !isAdmin) return;

    const q = query(
      collection(db, 'requests'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AssistanceRequest[];
      setAllRequests(requests);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    });

    return () => unsubscribe();
  }, [user, isAdmin]);

  // Driver: Listen to their own requests
  useEffect(() => {
    if (!user || profile?.role !== 'driver') return;

    const q = query(
      collection(db, 'requests'),
      where('driverId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AssistanceRequest[];
      
      setMyRequests(requests);
      
      const active = requests.find(r => ['pending', 'accepted', 'en_route', 'in_progress'].includes(r.status));
      setActiveRequest(active || null);
      
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    });

    return () => unsubscribe();
  }, [user, profile?.role]);

  // Responder (Mechanic/Tor Driver): Listen to pending requests
  useEffect(() => {
    if (!user || (profile?.role !== 'mechanic' && profile?.role !== 'tor_driver')) return;

    // First listen to jobs they accepted
    const qAccepted = query(
      collection(db, 'requests'),
      where('mechanicId', '==', user.uid),
      where('status', 'in', ['accepted', 'en_route', 'in_progress']),
      limit(1)
    );

    const unsubAccepted = onSnapshot(qAccepted, (snapshot) => {
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data();
        setActiveRequest({ id: snapshot.docs[0].id, ...data } as AssistanceRequest);
      } else {
        setActiveRequest(null);
      }
    });

    // Also listen to all pending requests in the area (simplilfied: all pending)
    const qPending = query(
      collection(db, 'requests'),
      where('status', 'in', ['pending']),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubPending = onSnapshot(qPending, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AssistanceRequest[];
      setPendingRequests(requests);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    });

    return () => {
      unsubAccepted();
      unsubPending();
    };
  }, [user, profile?.role]);

  const createRequest = async (category: AssistanceRequest['category'], description: string, location: AssistanceRequest['location']) => {
    if (!user) return;
    const requestData = {
      driverId: user.uid,
      status: 'pending',
      category,
      description,
      location,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    try {
      const docRef = await addDoc(collection(db, 'requests'), requestData);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'requests');
    }
  };

  const acceptRequest = async (requestId: string) => {
    if (!user || (profile?.role !== 'mechanic' && profile?.role !== 'tor_driver')) return;
    const requestRef = doc(db, 'requests', requestId);
    try {
      await updateDoc(requestRef, {
        mechanicId: user.uid,
        status: 'accepted',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${requestId}`);
    }
  };

  const updateRequestStatus = async (requestId: string, status: AssistanceRequest['status']) => {
    const requestRef = doc(db, 'requests', requestId);
    try {
      await updateDoc(requestRef, {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${requestId}`);
    }
  };

  return {
    activeRequest,
    pendingRequests,
    myRequests,
    allRequests,
    loading,
    createRequest,
    acceptRequest,
    updateRequestStatus
  };
}
