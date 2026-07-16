import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contestId: {
      type: Number,
      required: true,
    },
    problemIndex: {
      type: String,
      required: true,
    },
    problemName: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
    // SM-2 fields
    repetitions: {
      type: Number,
      default: 0,
    },
    interval: {
      type: Number,
      default: 1, // days
    },
    easeFactor: {
      type: Number,
      default: 2.5,
    },
    nextRevisionDate: {
      type: Date,
      required: true,
      index: true,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    // Derived priority (recomputed on each review)
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
  },
  { timestamps: true }
);

// Unique: one revision card per user+problem
revisionSchema.index({ userId: 1, contestId: 1, problemIndex: 1 }, { unique: true });

const Revision = mongoose.model('Revision', revisionSchema);

export default Revision;
