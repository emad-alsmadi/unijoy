import mongoose from 'mongoose';

export interface HallDocument extends mongoose.Document {
  name: string;
  location: string;
  capacity: number;
  status: 'available' | 'reserved';
  createdAt: Date;
  updatedAt: Date;
}

export interface HallResponse {
  _id: string;
  name: string;
  location: string;
  capacity: number;
  status: string;
}