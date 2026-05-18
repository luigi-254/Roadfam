import { auth } from '../lib/firebase';

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface UserFriendlyError {
  id: string;
  title: string;
  message: string;
  icon?: string;
  severity: ErrorSeverity;
  isNetworkError: boolean;
}

type ErrorListener = (error: UserFriendlyError | null) => void;

class ErrorService {
  private listeners: Set<ErrorListener> = new Set();
  private currentError: UserFriendlyError | null = null;

  subscribe(listener: ErrorListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(error: UserFriendlyError | null) {
    this.currentError = error;
    this.listeners.forEach(l => l(error));
  }

  clearError() {
    this.notify(null);
  }

  /**
   * Logs error to "Analytics" (Simulated)
   * In a real app, this would send data to Sentry, Mixpanel, or custom backend
   */
  logToAnalytics(error: any, context: string) {
    const errorLog = {
      timestamp: new Date().toISOString(),
      userId: auth.currentUser?.uid || 'anonymous',
      context,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      userAgent: navigator.userAgent,
      online: navigator.onLine
    };

    console.group(`[ERROR_ANALYTICS] ${context}`);
    console.table(errorLog);
    console.groupEnd();

    // Example: If we had a logging endpoint
    // fetch('/api/logs', { method: 'POST', body: JSON.stringify(errorLog) }).catch(() => {});
  }

  /**
   * Translates Firebase/Firestore errors into human-readable versions
   */
  getUserMessage(error: any): UserFriendlyError {
    const message = error instanceof Error ? error.message : String(error);
    const id = Math.random().toString(36).substr(2, 9);
    
    let result: UserFriendlyError;

    // Check for network/connection issues
    if (
      !navigator.onLine || 
      message.includes('unavailable') || 
      message.includes('offline') || 
      message.includes('failed-precondition')
    ) {
      result = {
        id,
        title: 'Connection Interrupted',
        message: 'We are having trouble reaching our servers. Your changes will sync automatically once your connection stabilizes.',
        severity: ErrorSeverity.MEDIUM,
        isNetworkError: true
      };
    } else if (message.includes('permission-denied') || message.includes('insufficient permissions')) {
      // Check for Permission issues
      result = {
        id,
        title: 'Access Restricted',
        message: 'You do not have permission to perform this action. Please ensure you are correctly logged in as a verified cluster operator.',
        severity: ErrorSeverity.HIGH,
        isNetworkError: false
      };
    } else {
      // Default Error
      result = {
        id,
        title: 'Unexpected Glitch',
        message: 'Something went wrong on our end. Our technicians have been notified.',
        severity: ErrorSeverity.LOW,
        isNetworkError: false
      };
    }

    this.notify(result);
    return result;
  }
}

export const errorService = new ErrorService();
