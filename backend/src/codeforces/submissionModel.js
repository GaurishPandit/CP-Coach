import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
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
      index: true,
    },
    problemIndex: {
      type: String,
      required: true,
    },
    problemName: {
      type: String,
      required: true,
    },
    verdict: {
      type: String,
      required: true,
      index: true, // e.g. "OK", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED"
    },
    programmingLanguage: {
      type: String,
    },
    creationTime: {
      type: Date,
      required: true,
      index: true,
    },
    passedTests: {
      type: Number,
      default: 0,
    },
    problemRating: {
      type: Number,
      index: true,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to avoid duplicate submissions for a user (uniqueness based on userId, contestId, problemIndex, creationTime)
// Note: creationTime in Codeforces API is unique for a submission.
submissionSchema.index({ userId: 1, contestId: 1, problemIndex: 1, creationTime: 1 }, { unique: true });

const Submission = mongoose.model('Submission', submissionSchema);

export default Submission;
