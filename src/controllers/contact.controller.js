import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Contact } from "../models/contact.model.js";
import {
  sendContactNotificationToAdmin,
  sendContactConfirmationToUser,
} from "../utils/emailService.js";

// Submit Contact Form (Public) - UPDATED WITH EMAIL
const submitContactForm = asyncHandler(async (req, res) => {
  const { name, email, company, service, message, phone } = req.body;

  // Validation
  if (!name || !email || !message) {
    throw new ApiError(400, "Name, email, and message are required");
  }

  // Get IP address and user agent
  const ipAddress =
    req.headers["x-forwarded-for"] || req.connection.remoteAddress;
  const userAgent = req.headers["user-agent"];

  // Create contact submission
  const contact = await Contact.create({
    name,
    email,
    company,
    service,
    message,
    phone,
    ipAddress,
    userAgent,
  });

  // Send email notifications asynchronously (don't block response)
  Promise.all([
    sendContactNotificationToAdmin({
      name,
      email,
      company,
      service,
      message,
      phone,
    }),
    sendContactConfirmationToUser(email, name),
  ])
    .then(([adminResult, userResult]) => {
      if (!adminResult.success) {
        console.error("Failed to send admin notification:", adminResult.error);
      }
      if (!userResult.success) {
        console.error("Failed to send user confirmation:", userResult.error);
      }
    })
    .catch((error) => {
      console.error("Email notification error:", error);
    });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { id: contact._id },
        "Thank you for contacting us! We'll get back to you soon."
      )
    );
});

// ... rest of the contact controller remains the same

// Get All Contact Submissions (Admin Only)
const getAllContactSubmissions = asyncHandler(async (req, res) => {
  const {
    status,
    priority,
    page = 1,
    limit = 20,
    sort = "-createdAt",
    search,
  } = req.query;

  // Build filter
  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { company: { $regex: search, $options: "i" } },
      { message: { $regex: search, $options: "i" } },
    ];
  }

  // Pagination
  const skip = (page - 1) * limit;

  const contacts = await Contact.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .populate("respondedBy", "fullName email")
    .lean();

  const total = await Contact.countDocuments(filter);

  // Get counts by status
  const statusCounts = await Contact.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        contacts,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit),
        },
        statusCounts,
      },
      "Contact submissions fetched successfully"
    )
  );
});

// Get Single Contact Submission (Admin Only)
const getContactById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const contact = await Contact.findById(id).populate(
    "respondedBy",
    "fullName email"
  );

  if (!contact) {
    throw new ApiError(404, "Contact submission not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, contact, "Contact submission fetched successfully"));
});

// Update Contact Status & Notes (Admin Only)
const updateContactStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, priority, adminNotes } = req.body;

  const contact = await Contact.findById(id);
  if (!contact) {
    throw new ApiError(404, "Contact submission not found");
  }

  // Update fields
  if (status) {
    contact.status = status;
    // Set respondedAt when status changes from 'new'
    if (contact.status !== "new" && !contact.respondedAt) {
      contact.respondedAt = new Date();
      contact.respondedBy = req.user._id;
    }
  }
  if (priority) contact.priority = priority;
  if (adminNotes !== undefined) contact.adminNotes = adminNotes;

  await contact.save();

  const updatedContact = await Contact.findById(id).populate(
    "respondedBy",
    "fullName email"
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedContact, "Contact submission updated successfully")
    );
});

// Delete Contact Submission (Admin Only)
const deleteContact = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const contact = await Contact.findByIdAndDelete(id);
  if (!contact) {
    throw new ApiError(404, "Contact submission not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Contact submission deleted successfully"));
});

// Mark as Spam (Admin Only)
const markAsSpam = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const contact = await Contact.findByIdAndUpdate(
    id,
    { status: "spam" },
    { new: true }
  );

  if (!contact) {
    throw new ApiError(404, "Contact submission not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, contact, "Marked as spam successfully"));
});

// Get Dashboard Stats (Admin Only)
const getContactStats = asyncHandler(async (req, res) => {
  const stats = await Contact.aggregate([
    {
      $facet: {
        statusBreakdown: [
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ],
        priorityBreakdown: [
          { $group: { _id: "$priority", count: { $sum: 1 } } },
        ],
        serviceBreakdown: [
          { $group: { _id: "$service", count: { $sum: 1 } } },
        ],
        recentSubmissions: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $project: {
              name: 1,
              email: 1,
              service: 1,
              status: 1,
              createdAt: 1,
            },
          },
        ],
        total: [{ $count: "count" }],
      },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, stats[0], "Contact stats fetched successfully"));
});

export {
  submitContactForm,
  getAllContactSubmissions,
  getContactById,
  updateContactStatus,
  deleteContact,
  markAsSpam,
  getContactStats,
};