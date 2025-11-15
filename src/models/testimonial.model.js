import mongoose from "mongoose";

const testimonialSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    company: {
      type: String,
      trim: true,
    },
    designation: {
      type: String,
      trim: true,
    },
    content: {
      type: String,
      required: [true, "Testimonial content is required"],
      maxlength: [500, "Testimonial cannot exceed 500 characters"],
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    avatar: {
      type: String, // Cloudinary URL
    },
    avatarPublicId: {
      type: String, // Cloudinary public ID
    },
    featured: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0, // Lower number = higher priority
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    source: {
      type: String,
      enum: ["website", "linkedin", "google", "email", "direct"],
      default: "website",
    },
    linkedinProfile: {
      type: String,
    },
    courseOrService: {
      type: String, // Which course/service they're reviewing
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
testimonialSchema.index({ featured: 1 });
testimonialSchema.index({ isActive: 1 });
testimonialSchema.index({ displayOrder: 1 });

export const Testimonial = mongoose.model("Testimonial", testimonialSchema);