import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { Send } from 'lucide-react';

interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: any;
}

export function ChatBox({ requestId }: { requestId: string }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'requests', requestId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Message[];
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [requestId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    await addDoc(collection(db, 'requests', requestId, 'messages'), {
      senderId: user.uid,
      text: newMessage,
      createdAt: serverTimestamp()
    });
    setNewMessage('');
  };

  return (
    <div className="flex flex-col h-[400px] bg-high-surface rounded-xl border border-high-border overflow-hidden shadow-2xl">
      <div className="high-section-header bg-black/20">
        <span>COMMUNICATION_LINK</span>
        <div className="flex gap-1">
          <div className="w-1 h-1 bg-high-success rounded-full animate-pulse" />
          <div className="w-1 h-1 bg-high-success rounded-full animate-pulse delay-75" />
          <div className="w-1 h-1 bg-high-success rounded-full animate-pulse delay-150" />
        </div>
      </div>
      
      <div 
        ref={scrollRef} 
        onPointerDown={e => e.stopPropagation()}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10"
      >
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-center p-6 opacity-30">
            <p className="text-[10px] font-mono tracking-widest uppercase">Encryption established. Awaiting signal.</p>
          </div>
        )}
        {messages.map((ms) => (
          <div 
            key={ms.id} 
            className={`flex flex-col ${ms.senderId === user?.uid ? 'items-end' : 'items-start'}`}
          >
            <div className={`text-[9px] font-mono mb-1 ${ms.senderId === user?.uid ? 'text-high-accent' : 'text-high-text-s'}`}>
              {ms.senderId === user?.uid ? 'OPERATOR_SELF' : 'REMOTE_UNIT'}
            </div>
            <div className={`max-w-[85%] p-3 rounded-lg text-xs leading-relaxed font-medium ${
              ms.senderId === user?.uid 
                ? 'bg-high-accent text-white rounded-tr-none border border-orange-400/20' 
                : 'bg-white/5 text-high-text-p rounded-tl-none border border-white/5'
            }`}>
              {ms.text}
            </div>
          </div>
        ))}
      </div>

      <form 
        onSubmit={handleSendMessage} 
        onPointerDown={e => e.stopPropagation()}
        className="p-4 bg-black/40 border-t border-high-border flex gap-2"
      >
        <input 
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="SEND COMMAND..."
          className="flex-1 bg-black/60 border border-white/10 rounded-lg px-4 py-2.5 text-xs text-white placeholder:text-white/10 focus:outline-none focus:border-high-accent font-mono"
        />
        <button 
          type="submit"
          className="bg-high-accent p-2.5 rounded-lg text-white hover:bg-orange-600 transition-all shadow-lg shadow-orange-900/40"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
