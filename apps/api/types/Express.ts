import 'express';

// Extend Express types for better TypeScript support
declare global {
  namespace Express {
    interface User {
      _id: string;
      name: string;
      email: string;
      role: 'user' | 'host' | 'admin';
      hostStatus?: 'pending' | 'approved' | 'rejected';
      profileInfo?: string;
      hostCategory?: string;
    }

    interface Request {
      userId?: string;
      userRole?: 'user' | 'host' | 'admin';
      requestId?: string;
      apiVersion?: string;
    }
  }
}