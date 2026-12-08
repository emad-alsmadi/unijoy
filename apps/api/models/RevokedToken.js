const mongoose = require('mongoose');

/**
 * Denylist of individual access tokens revoked by "log out" (one device).
 * Entries delete themselves when the token would have expired anyway (TTL index),
 * so the collection only ever holds still-valid-but-revoked tokens.
 */
const revokedTokenSchema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  expiresAt: { type: Date, required: true },
});

revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('RevokedToken', revokedTokenSchema);
