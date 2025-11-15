import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Article } from "../models/article.model.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

// Create Article (Admin Only)
const createArticle = asyncHandler(async (req, res) => {
  const {
    title,
    excerpt,
    content,
    imageAlt,
    category,
    tags,
    author,
    published,
    scheduledPublishDate,
    featured,
    commentsEnabled,
    seo,
  } = req.body;

  // Validation
  if (!title || !excerpt || !content) {
    throw new ApiError(400, "Title, excerpt, and content are required");
  }

  // Check if featured image uploaded
  if (!req.file) {
    throw new ApiError(400, "Featured image is required");
  }

  // Upload image to Cloudinary
  const imageUpload = await uploadOnCloudinary(req.file.path, "articles");
  if (!imageUpload) {
    throw new ApiError(500, "Failed to upload image");
  }

  // Parse JSON fields if they're strings
  const parsedTags = typeof tags === "string" ? JSON.parse(tags) : tags || [];
  const parsedAuthor = typeof author === "string" ? JSON.parse(author) : author || {};
  const parsedSeo = typeof seo === "string" ? JSON.parse(seo) : seo || {};

  // Create article
  const article = await Article.create({
    title,
    excerpt,
    content,
    featuredImage: imageUpload.secure_url,
    featuredImagePublicId: imageUpload.public_id,
    imageAlt,
    category,
    tags: parsedTags,
    author: parsedAuthor,
    published: published === "true",
    scheduledPublishDate,
    featured: featured === "true",
    commentsEnabled: commentsEnabled !== "false",
    seo: parsedSeo,
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, article, "Article created successfully"));
});

// Get All Articles (Public + Filters)
const getAllArticles = asyncHandler(async (req, res) => {
  const {
    published = "true",
    category,
    featured,
    tag,
    page = 1,
    limit = 10,
    sort = "-publishedDate",
    search,
  } = req.query;

  // Build filter object
  const filter = {};
  
  // Only show published articles to public (unless admin requests all)
  if (published) filter.published = published === "true";
  if (category) filter.category = category;
  if (featured) filter.featured = featured === "true";
  if (tag) filter.tags = { $in: [tag] };
  
  // Search functionality
  if (search) {
    filter.$text = { $search: search };
  }

  // Pagination
  const skip = (page - 1) * limit;

  const articles = await Article.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .populate("createdBy", "fullName email")
    .populate("relatedArticles", "title slug featuredImage excerpt")
    .select("-content") // Exclude full content for list view
    .lean();

  const total = await Article.countDocuments(filter);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        articles,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Articles fetched successfully"
    )
  );
});

// Get Single Article by Slug (Public)
const getArticleBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const article = await Article.findOne({ slug })
    .populate("createdBy", "fullName email")
    .populate("lastEditedBy", "fullName email")
    .populate("relatedArticles", "title slug featuredImage excerpt category readTime");

  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  // Only allow viewing unpublished articles if user is admin
  if (!article.published && (!req.user || req.user.role !== "admin")) {
    throw new ApiError(403, "This article is not published yet");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, article, "Article fetched successfully"));
});

// Increment Article View Count (Public)
const incrementArticleViews = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const article = await Article.findOneAndUpdate(
    { slug, published: true },
    { $inc: { views: 1 } },
    { new: true }
  ).select("views");

  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, article, "View count updated"));
});

// Update Article (Admin Only)
const updateArticle = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body };

  // Find article
  const article = await Article.findById(id);
  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  // Handle image update
  if (req.file) {
    // Delete old image from Cloudinary
    if (article.featuredImagePublicId) {
      await deleteFromCloudinary(article.featuredImagePublicId);
    }

    // Upload new image
    const imageUpload = await uploadOnCloudinary(req.file.path, "articles");
    if (!imageUpload) {
      throw new ApiError(500, "Failed to upload new image");
    }

    updateData.featuredImage = imageUpload.secure_url;
    updateData.featuredImagePublicId = imageUpload.public_id;
  }

  // Parse JSON fields if they exist
  if (updateData.tags && typeof updateData.tags === "string") {
    updateData.tags = JSON.parse(updateData.tags);
  }
  if (updateData.author && typeof updateData.author === "string") {
    updateData.author = JSON.parse(updateData.author);
  }
  if (updateData.seo && typeof updateData.seo === "string") {
    updateData.seo = JSON.parse(updateData.seo);
  }
  if (updateData.relatedArticles && typeof updateData.relatedArticles === "string") {
    updateData.relatedArticles = JSON.parse(updateData.relatedArticles);
  }

  // Track who edited
  updateData.lastEditedBy = req.user._id;

  // Update article
  const updatedArticle = await Article.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .populate("createdBy", "fullName email")
    .populate("lastEditedBy", "fullName email");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedArticle, "Article updated successfully"));
});

// Delete Article (Admin Only)
const deleteArticle = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const article = await Article.findById(id);
  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  // Delete featured image from Cloudinary
  if (article.featuredImagePublicId) {
    await deleteFromCloudinary(article.featuredImagePublicId);
  }

  await Article.findByIdAndDelete(id);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Article deleted successfully"));
});

// Publish/Unpublish Article (Admin Only)
const togglePublishArticle = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const article = await Article.findById(id);
  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  article.published = !article.published;
  
  // Set published date when publishing for first time
  if (article.published && !article.publishedDate) {
    article.publishedDate = new Date();
  }

  await article.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        article,
        `Article ${article.published ? "published" : "unpublished"} successfully`
      )
    );
});

// Toggle Featured Article (Admin Only)
const toggleFeaturedArticle = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const article = await Article.findById(id);
  if (!article) {
    throw new ApiError(404, "Article not found");
  }

  article.featured = !article.featured;
  await article.save();

  return res
    .status(200)
    .json(
      new ApiResponse(200, article, "Article featured status updated successfully")
    );
});

// Get Featured Articles (Public)
const getFeaturedArticles = asyncHandler(async (req, res) => {
  const { limit = 3 } = req.query;

  const articles = await Article.find({ featured: true, published: true })
    .sort("-publishedDate")
    .limit(parseInt(limit))
    .select("-content")
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, articles, "Featured articles fetched successfully"));
});

// Get Popular Articles (Public)
const getPopularArticles = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;

  const articles = await Article.find({ published: true })
    .sort("-views")
    .limit(parseInt(limit))
    .select("title slug featuredImage excerpt views category readTime")
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, articles, "Popular articles fetched successfully"));
});

// Get Latest Articles (Public)
const getLatestArticles = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;

  const articles = await Article.find({ published: true })
    .sort("-publishedDate")
    .limit(parseInt(limit))
    .select("-content")
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, articles, "Latest articles fetched successfully"));
});

// Get Articles by Category (Public)
const getArticlesByCategory = asyncHandler(async (req, res) => {
  const { category } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const skip = (page - 1) * limit;

  const articles = await Article.find({ category, published: true })
    .sort("-publishedDate")
    .skip(skip)
    .limit(parseInt(limit))
    .select("-content")
    .lean();

  const total = await Article.countDocuments({ category, published: true });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        articles,
        category,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Articles by category fetched successfully"
    )
  );
});

// Get Articles by Tag (Public)
const getArticlesByTag = asyncHandler(async (req, res) => {
  const { tag } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const skip = (page - 1) * limit;

  const articles = await Article.find({ tags: tag, published: true })
    .sort("-publishedDate")
    .skip(skip)
    .limit(parseInt(limit))
    .select("-content")
    .lean();

  const total = await Article.countDocuments({ tags: tag, published: true });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        articles,
        tag,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Articles by tag fetched successfully"
    )
  );
});

// Search Articles (Public)
const searchArticles = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 10 } = req.query;

  if (!q) {
    throw new ApiError(400, "Search query is required");
  }

  const skip = (page - 1) * limit;

  const articles = await Article.find({
    $text: { $search: q },
    published: true,
  })
    .sort({ score: { $meta: "textScore" } })
    .skip(skip)
    .limit(parseInt(limit))
    .select("-content")
    .lean();

  const total = await Article.countDocuments({
    $text: { $search: q },
    published: true,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        articles,
        query: q,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Search results fetched successfully"
    )
  );
});

export {
  createArticle,
  getAllArticles,
  getArticleBySlug,
  incrementArticleViews,
  updateArticle,
  deleteArticle,
  togglePublishArticle,
  toggleFeaturedArticle,
  getFeaturedArticles,
  getPopularArticles,
  getLatestArticles,
  getArticlesByCategory,
  getArticlesByTag,
  searchArticles,
};