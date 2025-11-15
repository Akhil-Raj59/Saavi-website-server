import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Event } from "../models/event.model.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

// Create Event (Admin Only)
const createEvent = asyncHandler(async (req, res) => {
  const {
    title,
    metaTitle,
    metaDescription,
    category,
    audience,
    status,
    mode,
    startDate,
    endDate,
    timezone,
    capacity,
    price,
    imageAlt,
    shortExcerpt,
    fullDescription,
    speakers,
    tags,
    registrationLink,
    recordingLink,
    slidesLink,
    featured,
  } = req.body;

  // Validation
  if (!title || !startDate || !shortExcerpt) {
    throw new ApiError(400, "Title, start date, and excerpt are required");
  }

  // Check if image uploaded
  if (!req.file) {
    throw new ApiError(400, "Event image is required");
  }

  // Upload image to Cloudinary
  const imageUpload = await uploadOnCloudinary(req.file.path, "events");
  if (!imageUpload) {
    throw new ApiError(500, "Failed to upload image");
  }

  // Create event
  const event = await Event.create({
    title,
    metaTitle: metaTitle || title,
    metaDescription,
    category,
    audience,
    status,
    mode,
    startDate,
    endDate,
    timezone,
    capacity,
    price: price ? JSON.parse(price) : { currency: "INR", value: 0 },
    image: imageUpload.secure_url,
    imagePublicId: imageUpload.public_id,
    imageAlt,
    shortExcerpt,
    fullDescription,
    speakers: speakers ? JSON.parse(speakers) : [],
    tags: tags ? JSON.parse(tags) : [],
    registrationLink,
    recordingLink,
    slidesLink,
    featured: featured === "true",
    createdBy: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, event, "Event created successfully"));
});

// Get All Events (Public + Filters)
const getAllEvents = asyncHandler(async (req, res) => {
  const {
    status,
    category,
    mode,
    featured,
    page = 1,
    limit = 10,
    sort = "-startDate",
    search,
  } = req.query;

  // Build filter object
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (mode) filter.mode = mode;
  if (featured) filter.featured = featured === "true";
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { shortExcerpt: { $regex: search, $options: "i" } },
      { tags: { $in: [new RegExp(search, "i")] } },
    ];
  }

  // Pagination
  const skip = (page - 1) * limit;

  const events = await Event.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .populate("createdBy", "fullName email")
    .lean();

  const total = await Event.countDocuments(filter);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        events,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
      },
      "Events fetched successfully"
    )
  );
});

// Get Single Event by Slug (Public)
const getEventBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const event = await Event.findOne({ slug }).populate(
    "createdBy",
    "fullName email"
  );

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, event, "Event fetched successfully"));
});

// Update Event (Admin Only)
const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body };

  // Find event
  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  // Handle image update
  if (req.file) {
    // Delete old image from Cloudinary
    if (event.imagePublicId) {
      await deleteFromCloudinary(event.imagePublicId);
    }

    // Upload new image
    const imageUpload = await uploadOnCloudinary(req.file.path, "events");
    if (!imageUpload) {
      throw new ApiError(500, "Failed to upload new image");
    }

    updateData.image = imageUpload.secure_url;
    updateData.imagePublicId = imageUpload.public_id;
  }

  // Parse JSON fields if they exist
  if (updateData.price && typeof updateData.price === "string") {
    updateData.price = JSON.parse(updateData.price);
  }
  if (updateData.speakers && typeof updateData.speakers === "string") {
    updateData.speakers = JSON.parse(updateData.speakers);
  }
  if (updateData.tags && typeof updateData.tags === "string") {
    updateData.tags = JSON.parse(updateData.tags);
  }

  // Update event
  const updatedEvent = await Event.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate("createdBy", "fullName email");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedEvent, "Event updated successfully"));
});

// Delete Event (Admin Only)
const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  // Delete image from Cloudinary
  if (event.imagePublicId) {
    await deleteFromCloudinary(event.imagePublicId);
  }

  await Event.findByIdAndDelete(id);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Event deleted successfully"));
});

// Toggle Event Status (Admin Only)
const toggleEventStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["scheduled", "completed", "cancelled", "postponed"].includes(status)) {
    throw new ApiError(400, "Invalid status");
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  ).populate("createdBy", "fullName email");

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, event, "Event status updated successfully"));
});

// Toggle Featured Event (Admin Only)
const toggleFeaturedEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const event = await Event.findById(id);
  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  event.featured = !event.featured;
  await event.save();

  return res
    .status(200)
    .json(
      new ApiResponse(200, event, "Event featured status updated successfully")
    );
});

// Get Upcoming Events (Public)
const getUpcomingEvents = asyncHandler(async (req, res) => {
  const { limit = 5 } = req.query;

  const events = await Event.find({
    status: "scheduled",
    startDate: { $gte: new Date() },
  })
    .sort("startDate")
    .limit(parseInt(limit))
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, events, "Upcoming events fetched successfully"));
});

// Get Featured Events (Public)
const getFeaturedEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ featured: true })
    .sort("-startDate")
    .limit(3)
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, events, "Featured events fetched successfully"));
});

export {
  createEvent,
  getAllEvents,
  getEventBySlug,
  updateEvent,
  deleteEvent,
  toggleEventStatus,
  toggleFeaturedEvent,
  getUpcomingEvents,
  getFeaturedEvents,
};