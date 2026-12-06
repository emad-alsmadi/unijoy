import mongoose from 'mongoose';

export interface UserDocument extends mongoose.Document {
  name: string;
  email: string;
  password: string;
  role: 'user' | 'host' | 'admin';
  profileInfo?: string;
  hostStatus: 'pending' | 'approved' | 'rejected';
  registeredEvents: mongoose.Types.ObjectId[];
  createdEvents: mongoose.Types.ObjectId[];
  hostCategory?: mongoose.Types.ObjectId;
  resetToken?: string;
  resetTokenExpiration?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCreationAttrs {
  name: string;
  email: string;
  password: string;
  role?: 'user' | 'host';
}

export interface UserLoginAttrs {
  email: string;
  password: string;
}

export interface UserResponse {
  _id: string;
  name: string;
  email: string;
  role: string;
  hostStatus?: string;
  profileInfo?: string;
  hostCategory?: string;
  registeredEvents?: string[];
  createdEvents?: string[];
}