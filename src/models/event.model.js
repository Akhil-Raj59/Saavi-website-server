import mongoose from "mongoose";

const speakerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  title: {
    type: String,
  },
  org: {
    type: String,
  },
  profileUrl: {
    type: String,
  },
  image: {
    type: String,
  },
});

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      trim: true,
    },
    metaTitle: {
      type: String,
      trim: true,
    },
    metaDescription: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: ["Training", "Workshop", "Webinar", "Masterclass", "Conference"],
      default: "Training",
    },
    audience: {
      type: String,
      default: "Professionals",
    },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled", "postponed"],
      default: "scheduled",
    },
    mode: {
      type: String,
      enum: ["online", "in-person", "hybrid"],
      default: "online",
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    capacity: {
      type: Number,
      default: null,
    },
    price: {
      currency: {
        type: String,
        default: "INR",
      },
      value: {
        type: Number,
        default: 0,
      },
    },
    image: {
      type: String, // Cloudinary URL
      required: [true, "Event image is required"],
    },
    imagePublicId: {
      type: String, // Cloudinary public ID for deletion
    },
    imageAlt: {
      type: String,
      default: "Event image",
    },
    shortExcerpt: {
      type: String,
      required: [true, "Short excerpt is required"],
      maxlength: [500, "Excerpt cannot exceed 500 characters"],
    },
    fullDescription: {
      type: String, // Detailed description (optional for now)
    },
    speakers: [speakerSchema],
    tags: {
      type: [String],
      default: [],
    },
    registrationLink: {
      type: String,
    },
    recordingLink: {
      type: String,
    },
    slidesLink: {
      type: String,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    attendees: {
      type: Number,
      default: 0,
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

// Auto-generate slug from title before saving
eventSchema.pre("save", function (next) {
  if (this.isModified("title") && !this.slug) {
    const date = new Date(this.startDate).toISOString().split("T")[0];
    this.slug = `${this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${date}`;
  }
  next();
});

// Index for faster queries
eventSchema.index({ slug: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ startDate: -1 });
eventSchema.index({ category: 1 });

export const Event = mongoose.model("Event", eventSchema);