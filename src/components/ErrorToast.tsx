import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, WifiOff, X, ShieldAlert } from 'lucide-react';
import { errorService, UserFriendlyError, ErrorSeverity } from '../services/errorService';

export function ErrorToast() {
  const [error, setError] = useState<UserFriendlyError | null>(null);

  useEffect(() => {
    return errorService.subscribe((err) => {
      setError(err);
      
      // Auto-clear low severity errors after 5 seconds
      if (err && err.severity === ErrorSeverity.LOW) {
        const timer = setTimeout(() => {
          errorService.clearError();
        }, 5000);
        return () => clearTimeout(timer);
      }
    });
  }, []);

  if (!error) return null;

  const getIcon = () => {
    if (error.isNetworkError) return <WifiOff className="w-5 h-5" />;
    if (error.severity === ErrorSeverity.HIGH || error.severity === ErrorSeverity.CRITICAL) {
      return <ShieldAlert className="w-5 h-5" />;
    }
    return <AlertTriangle className="w-5 h-5" />;
  };

  const getSeverityColor = () => {
    switch (error.severity) {
      case ErrorSeverity.CRITICAL: return 'border-red-600 bg-red-950/40 text-red-100';
      case ErrorSeverity.HIGH: return 'border-red-500/50 bg-red-950/20 text-red-100';
      case ErrorSeverity.MEDIUM: return 'border-high-accent/50 bg-orange-950/20 text-orange-100';
      default: return 'border-high-border bg-high-surface text-high-text-p';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className={`fixed bottom-12 right-6 z-[100] w-[380px] p-4 border rounded-xl shadow-2xl backdrop-blur-md flex gap-4 ${getSeverityColor()}`}
      >
        <div className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
          error.severity === ErrorSeverity.MEDIUM ? 'bg-high-accent/20 text-high-accent' : 
          error.severity === ErrorSeverity.HIGH ? 'bg-red-600/20 text-red-500' : 'bg-white/5 text-high-text-s'
        }`}>
          {getIcon()}
        </div>
        
        <div className="flex-1 space-y-1">
          <h4 className="text-xs font-black uppercase tracking-widest">{error.title}</h4>
          <p className="text-[11px] leading-relaxed opacity-80 font-medium">{error.message}</p>
        </div>

        <button 
          onClick={() => errorService.clearError()}
          className="shrink-0 p-1 hover:bg-white/10 rounded-md h-fit transition-colors"
        >
          <X className="w-4 h-4 opacity-50" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
