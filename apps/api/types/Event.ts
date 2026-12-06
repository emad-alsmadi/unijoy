import mongoose from 'mongoose';

export interface EventDocument extends mongoose.Document {
  title: string;
  description: string;
  date: Date;
  startDate: Date;
  endDate: Date;
  time: string;
  image?: string;
  capacity: number;
  status: 'pending' | 'approved' | 'rejected';
  location: string;
  price?: number;
  host: mongoose.Types.ObjectId;
  hall?: mongoose.Types.ObjectId;
  category: mongoose.Types.ObjectId;
  registeredUsers: mongoose.Types.ObjectId[];
}

export interface EventCreationAttrs {
  title: string;
  description: string;
  date: Date;
  startDate: Date;
  endDate: Date;
  time: string;
  capacity: number;
  location: string;
  price?: number;
  host: mongoose.Types.ObjectId;
  hall?: mongoose.Types.ObjectId;
  category: mongoose.Types.ObjectId;
}

export interface EventResponse {
  _id: string;
  title: string;
  description: string;
  date: string;
  startDate: string;
  endDate: string;
  time: string;
  image?: string;
  capacity: number;
  status: string;
  location: string;
  price?: number;
  host: string;
  hall?: string;
  category: string;
  registeredUsers: string[];
  createdAt: Date;
  updatedAt: Date;
}