import mongoose from 'mongoose';

export interface HostCategoryDocument extends mongoose.Document {
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface HostCategoryResponse {
  _id: string;
  name: string;
  description?: string;
}