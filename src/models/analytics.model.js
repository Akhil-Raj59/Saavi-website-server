import mongoose from "mongoose";

const analyticsSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["page_view", "event_registration", "article_view", "contact_form"],
      required: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "referenceModel",
    },
    referenceModel: {
      type: String,
      enum: ["Event", "Article", "Contact"],
    },
    ipAddress: String,
    userAgent: String,
    country: String,
    device: String,
    metadata: mongoose.Schema.Types.Mixed,
  },
  {
    timestamps: true,
  }
);

analyticsSchema.index({ type: 1 });
analyticsSchema.index({ createdAt: -1 });
analyticsSchema.index({ referenceId: 1 });

export const Analytics = mongoose.model("Analytics", analyticsSchema);