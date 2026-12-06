import mongoose from 'mongoose';

export interface HallReservationDocument extends mongoose.Document {
  hall: mongoose.Types.ObjectId;
  event: mongoose.Types.ObjectId;
  startDate: Date;
  endDate: Date;
  status: 'reserved' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export interface HallReservationResponse {
  _id: string;
  hall: string;
  event: string;
  startDate: string;
  endDate: string;
  status: string;
}