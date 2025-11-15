import mongoose from "mongoose";

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Article title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
    },
    excerpt: {
      type: String,
      required: [true, "Article excerpt is required"],
      maxlength: [300, "Excerpt cannot exceed 300 characters"],
    },
    content: {
      type: String,
      required: [true, "Article content is required"],
    },
    featuredImage: {
      type: String, // Cloudinary URL
      required: [true, "Featured image is required"],
    },
    featuredImagePublicId: {
      type: String, // Cloudinary public ID for deletion
    },
    imageAlt: {
      type: String,
      default: "Article featured image",
    },
    category: {
      type: String,
      enum: [
        "AI/ML",
        "Security",
        "Training",
        "Technology",
        "Business",
        "Tutorial",
        "News",
        "Case Study",
        "Research",
      ],
      default: "Technology",
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: function (v) {
          return v.length <= 10;
        },
        message: "Cannot have more than 10 tags",
      },
    },
    author: {
      name: {
        type: String,
        default: "Nanda Kumar",
      },
      designation: {
        type: String,
        default: "Founder & CEO, SaaviGen.AI",
      },
      avatar: {
        type: String,
        default: "assets/images/NandaKumar.jpeg",
      },
      bio: {
        type: String,
      },
    },
    readTime: {
      type: Number, // in minutes
      default: 5,
    },
    published: {
      type: Boolean,
      default: false,
    },
    publishedDate: {
      type: Date,
    },
    scheduledPublishDate: {
      type: Date, // For scheduling future posts
    },
    views: {
      type: Number,
      default: 0,
    },
    likes: {
      type: Number,
      default: 0,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    // SEO Meta Tags
    seo: {
      metaTitle: {
        type: String,
        maxlength: [60, "Meta title should not exceed 60 characters"],
      },
      metaDescription: {
        type: String,
        maxlength: [160, "Meta description should not exceed 160 characters"],
      },
      metaKeywords: {
        type: [String],
        validate: {
          validator: function (v) {
            return v.length <= 15;
          },
          message: "Cannot have more than 15 meta keywords",
        },
      },
      ogTitle: {
        type: String, // Open Graph title for social media
      },
      ogDescription: {
        type: String,
      },
      ogImage: {
        type: String, // Open Graph image URL
      },
      twitterCard: {
        type: String,
        enum: ["summary", "summary_large_image", "app", "player"],
        default: "summary_large_image",
      },
      twitterTitle: {
        type: String,
      },
      twitterDescription: {
        type: String,
      },
      twitterImage: {
        type: String,
      },
      canonicalUrl: {
        type: String, // Canonical URL to prevent duplicate content
      },
      robots: {
        type: String,
        enum: ["index,follow", "noindex,follow", "index,nofollow", "noindex,nofollow"],
        default: "index,follow",
      },
      schemaMarkup: {
        type: String, // JSON-LD schema markup
      },
    },
    // Related Articles
    relatedArticles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Article",
      },
    ],
    // Comments (optional - for future)
    commentsEnabled: {
      type: Boolean,
      default: true,
    },
    // Admin fields
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate slug from title before saving
articleSchema.pre("save", function (next) {
  if (this.isModified("title") && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    
    // Add timestamp to ensure uniqueness
    const timestamp = Date.now().toString(36);
    this.slug = `${this.slug}-${timestamp}`;
  }
  next();
});

// Auto-calculate read time based on content word count
articleSchema.pre("save", function (next) {
  if (this.isModified("content")) {
    const wordsPerMinute = 200;
    const wordCount = this.content.trim().split(/\s+/).length;
    this.readTime = Math.ceil(wordCount / wordsPerMinute);
  }
  next();
});

// Auto-populate SEO fields if not provided
articleSchema.pre("save", function (next) {
  if (!this.seo.metaTitle) {
    this.seo.metaTitle = this.title.substring(0, 60);
  }
  if (!this.seo.metaDescription) {
    this.seo.metaDescription = this.excerpt.substring(0, 160);
  }
  if (!this.seo.ogTitle) {
    this.seo.ogTitle = this.title;
  }
  if (!this.seo.ogDescription) {
    this.seo.ogDescription = this.excerpt;
  }
  if (!this.seo.ogImage) {
    this.seo.ogImage = this.featuredImage;
  }
  if (!this.seo.twitterTitle) {
    this.seo.twitterTitle = this.title;
  }
  if (!this.seo.twitterDescription) {
    this.seo.twitterDescription = this.excerpt;
  }
  if (!this.seo.twitterImage) {
    this.seo.twitterImage = this.featuredImage;
  }
  next();
});

// Set published date when article is published
articleSchema.pre("save", function (next) {
  if (this.isModified("published") && this.published && !this.publishedDate) {
    this.publishedDate = new Date();
  }
  next();
});

// Indexes for faster queries
articleSchema.index({ slug: 1 });
articleSchema.index({ published: 1 });
articleSchema.index({ publishedDate: -1 });
articleSchema.index({ category: 1 });
articleSchema.index({ tags: 1 });
articleSchema.index({ featured: 1 });
articleSchema.index({ views: -1 });

// Text index for search functionality
articleSchema.index({
  title: "text",
  excerpt: "text",
  content: "text",
  tags: "text",
});

export const Article = mongoose.model("Article", articleSchema);