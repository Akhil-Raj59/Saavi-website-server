import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Testimonial } from "../models/testimonial.model.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "../utils/cloudinary.js";

// Create Testimonial (Admin Only)
const createTestimonial = asyncHandler(async (req, res) => {
  const {
    name,
    company,
    designation,
    content,
    rating,
    featured,
    displayOrder,
    source,
    linkedinProfile,
    courseOrService,
  } = req.body;

  // Validation
  if (!name || !content) {
    throw new ApiError(400, "Name and content are required");
  }

  let avatarUrl = null;
  let avatarPublicId = null;

  // Upload avatar if provided
  if (req.file) {
    const avatarUpload = await uploadOnCloudinary(
      req.file.path,
      "testimonials"
    );
    if (!avatarUpload) {
      throw new ApiError(500, "Failed to upload avatar");
    }
    avatarUrl = avatarUpload.secure_url;
    avatarPublicId = avatarUpload.public_id;
  }

  // Create testimonial
  const testimonial = await Testimonial.create({
    name,
    company,
    designation,
    content,
    rating: rating || 5,
    avatar: avatarUrl,
    avatarPublicId,
    featured: featured === "true",
    displayOrder: displayOrder || 0,
    source,
    linkedinProfile,
    courseOrService,
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, testimonial, "Testimonial created successfully"));
});

// Get All Testimonials (Public + Admin)
const getAllTestimonials = asyncHandler(async (req, res) => {
  const {
    featured,
    isActive = "true",
    page = 1,
    limit = 10,
    sort = "displayOrder",
  } = req.query;

  // Build filter
  const filter = {};
  if (featured) filter.featured = featured === "true";
  if (isActive) filter.isActive = isActive === "true";

  // Pagination
  const skip = (page - 1) * limit;

  const testimonials = await Testimonial.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .populate("createdBy", "fullName email")
    .lean();

  const total = await Testimonial.countDocuments(filter);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        testimonials,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Testimonials fetched successfully"
    )
  );
});

// Get Single Testimonial (Admin)
const getTestimonialById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const testimonial = await Testimonial.findById(id).populate(
    "createdBy",
    "fullName email"
  );

  if (!testimonial) {
    throw new ApiError(404, "Testimonial not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, testimonial, "Testimonial fetched successfully"));
});

// Update Testimonial (Admin Only)
const updateTestimonial = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  // Only allow specific fields to be updated
  const allowedFields = ['name', 'company', 'designation', 'content', 'rating'];
  const updateData = {};
  
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  // Find testimonial
  const testimonial = await Testimonial.findById(id);
  if (!testimonial) {
    throw new ApiError(404, "Testimonial not found");
  }

  // Handle avatar update
  if (req.file) {
    // Delete old avatar if exists
    if (testimonial.avatarPublicId) {
      await deleteFromCloudinary(testimonial.avatarPublicId);
    }

    // Upload new avatar
    const avatarUpload = await uploadOnCloudinary(
      req.file.path,
      "testimonials"
    );
    if (!avatarUpload) {
      throw new ApiError(500, "Failed to upload avatar");
    }

    updateData.avatar = avatarUpload.secure_url;
    updateData.avatarPublicId = avatarUpload.public_id;
  }

  // Update testimonial
  const updatedTestimonial = await Testimonial.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).populate("createdBy", "fullName email");

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedTestimonial, "Testimonial updated successfully")
    );
});

// Delete Testimonial (Admin Only)
const deleteTestimonial = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const testimonial = await Testimonial.findById(id);
  if (!testimonial) {
    throw new ApiError(404, "Testimonial not found");
  }

  // Delete avatar from Cloudinary if exists
  if (testimonial.avatarPublicId) {
    await deleteFromCloudinary(testimonial.avatarPublicId);
  }

  await Testimonial.findByIdAndDelete(id);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Testimonial deleted successfully"));
});

// Toggle Active Status (Admin Only)
const toggleTestimonialStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const testimonial = await Testimonial.findById(id);
  if (!testimonial) {
    throw new ApiError(404, "Testimonial not found");
  }

  testimonial.isActive = !testimonial.isActive;
  await testimonial.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        testimonial,
        `Testimonial ${testimonial.isActive ? "activated" : "deactivated"} successfully`
      )
    );
});

// Toggle Featured Status (Admin Only)
const toggleFeaturedTestimonial = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const testimonial = await Testimonial.findById(id);
  if (!testimonial) {
    throw new ApiError(404, "Testimonial not found");
  }

  testimonial.featured = !testimonial.featured;
  await testimonial.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        testimonial,
        "Testimonial featured status updated successfully"
      )
    );
});

// Get Featured Testimonials (Public)
const getFeaturedTestimonials = asyncHandler(async (req, res) => {
  const { limit = 3 } = req.query;

  const testimonials = await Testimonial.find({
    featured: true,
    isActive: true,
  })
    .sort("displayOrder")
    .limit(parseInt(limit))
    .lean();

  return res
    .status(200)
    .json(
      new ApiResponse(200, testimonials, "Featured testimonials fetched successfully")
    );
});

export {
  createTestimonial,
  getAllTestimonials,
  getTestimonialById,
  updateTestimonial,
  deleteTestimonial,
  toggleTestimonialStatus,
  toggleFeaturedTestimonial,
  getFeaturedTestimonials,
};