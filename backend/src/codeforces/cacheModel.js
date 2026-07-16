import mongoose from 'mongoose';

const cacheSchema = new mongoose.Schema(
  {
    endpoint: {
      type: String,
      required: true,
      index: true,
    },
    paramsHash: {
      type: String,
      required: true,
      index: true,
    },
    response: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create compound index for fast lookups
cacheSchema.index({ endpoint: 1, paramsHash: 1 }, { unique: true });

// Auto-delete documents when expiresAt is reached (MongoDB TTL index)
cacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Cache = mongoose.model('Cache', cacheSchema);

export default Cache;
