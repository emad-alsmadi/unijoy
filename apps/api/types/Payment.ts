import mongoose from 'mongoose';

export interface PaymentDocument extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  event: mongoose.Types.ObjectId;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  amount: number;
  status: 'pending' | 'completed' | 'refunded';
  createdAt: Date;
}

export interface PaymentResponse {
  _id: string;
  user: string;
  event: string;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  amount: number;
  status: string;
  createdAt: Date;
}