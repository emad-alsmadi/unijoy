const mongoose = require('mongoose');

/**
 * Profile picture, stored in our own database (never on third-party image hosts).
 * The website resizes it to 256x256 before upload, so documents stay small.
 * Kept out of the User document so profile reads don't carry the image bytes.
 */
const avatarSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    data: { type: Buffer, required: true },
    contentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Avatar', avatarSchema);
