import mongoose from 'mongoose';

const mistakeSchema = new mongoose.Schema(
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
    category: {
      type: String,
      enum: [
        'Incorrect Algorithm',
        'Implementation Error',
        'Corner Case Missed',
        'Time Limit Exceeded',
        'Memory Limit Exceeded',
        'Precision/Overflow Error',
        'Misread Problem',
      ],
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
    confidence: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
    timeTaken: {
      type: Number, // in minutes
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to avoid duplicate logs for the same user-problem pair
mistakeSchema.index({ userId: 1, contestId: 1, problemIndex: 1 }, { unique: true });

const Mistake = mongoose.model('Mistake', mistakeSchema);

export default Mistake;
