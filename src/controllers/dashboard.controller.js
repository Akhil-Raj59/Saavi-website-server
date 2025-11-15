import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Event } from "../models/event.model.js";
import { Article } from "../models/article.model.js";
import { Testimonial } from "../models/testimonial.model.js";
import { Contact } from "../models/contact.model.js";
import { User } from "../models/user.model.js";

// Get Overall Dashboard Stats
const getDashboardStats = asyncHandler(async (req, res) => {
  // Events Stats
  const totalEvents = await Event.countDocuments();
  const upcomingEvents = await Event.countDocuments({
    status: "scheduled",
    startDate: { $gte: new Date() },
  });
  const completedEvents = await Event.countDocuments({ status: "completed" });
  const featuredEvents = await Event.countDocuments({ featured: true });

  // Articles Stats
  const totalArticles = await Article.countDocuments();
  const publishedArticles = await Article.countDocuments({ published: true });
  const draftArticles = await Article.countDocuments({ published: false });
  const featuredArticles = await Article.countDocuments({ featured: true });
  const totalArticleViews = await Article.aggregate([
    { $group: { _id: null, totalViews: { $sum: "$views" } } },
  ]);

  // Testimonials Stats
  const totalTestimonials = await Testimonial.countDocuments();
  const activeTestimonials = await Testimonial.countDocuments({
    isActive: true,
  });
  const featuredTestimonials = await Testimonial.countDocuments({
    featured: true,
  });

  // Contact Stats
  const totalContacts = await Contact.countDocuments();
  const newContacts = await Contact.countDocuments({ status: "new" });
  const resolvedContacts = await Contact.countDocuments({ status: "resolved" });
  const pendingContacts = await Contact.countDocuments({
    status: { $in: ["new", "contacted", "in-progress"] },
  });

  // Users Stats
  const totalUsers = await User.countDocuments();
  const adminUsers = await User.countDocuments({ role: "admin" });

  // Recent Activity
  const recentEvents = await Event.find()
    .sort("-createdAt")
    .limit(5)
    .select("title status startDate createdAt");

  const recentArticles = await Article.find()
    .sort("-createdAt")
    .limit(5)
    .select("title published views createdAt");

  const recentContacts = await Contact.find()
    .sort("-createdAt")
    .limit(5)
    .select("name email service status createdAt");

  // Popular Articles
  const popularArticles = await Article.find({ published: true })
    .sort("-views")
    .limit(5)
    .select("title slug views category");

  // Monthly Stats (Last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyEventStats = await Event.aggregate([
    {
      $match: {
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { "_id.year": 1, "_id.month": 1 },
    },
  ]);

  const monthlyArticleStats = await Article.aggregate([
    {
      $match: {
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { "_id.year": 1, "_id.month": 1 },
    },
  ]);

  const monthlyContactStats = await Contact.aggregate([
    {
      $match: {
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { "_id.year": 1, "_id.month": 1 },
    },
  ]);

  // Events by Status
  const eventsByStatus = await Event.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  // Events by Category
  const eventsByCategory = await Event.aggregate([
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  // Articles by Category
  const articlesByCategory = await Article.aggregate([
    { $match: { published: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  // Contacts by Service
  const contactsByService = await Contact.aggregate([
    { $group: { _id: "$service", count: { $sum: 1 } } },
  ]);

  // Contacts by Status
  const contactsByStatus = await Contact.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const stats = {
    overview: {
      events: {
        total: totalEvents,
        upcoming: upcomingEvents,
        completed: completedEvents,
        featured: featuredEvents,
      },
      articles: {
        total: totalArticles,
        published: publishedArticles,
        drafts: draftArticles,
        featured: featuredArticles,
        totalViews: totalArticleViews[0]?.totalViews || 0,
      },
      testimonials: {
        total: totalTestimonials,
        active: activeTestimonials,
        featured: featuredTestimonials,
      },
      contacts: {
        total: totalContacts,
        new: newContacts,
        pending: pendingContacts,
        resolved: resolvedContacts,
      },
      users: {
        total: totalUsers,
        admins: adminUsers,
      },
    },
    recentActivity: {
      events: recentEvents,
      articles: recentArticles,
      contacts: recentContacts,
    },
    analytics: {
      popularArticles,
      monthlyStats: {
        events: monthlyEventStats,
        articles: monthlyArticleStats,
        contacts: monthlyContactStats,
      },
      distribution: {
        eventsByStatus,
        eventsByCategory,
        articlesByCategory,
        contactsByService,
        contactsByStatus,
      },
    },
  };

  return res
    .status(200)
    .json(new ApiResponse(200, stats, "Dashboard stats fetched successfully"));
});

// Get Events Analytics
const getEventsAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const totalEvents = await Event.countDocuments(dateFilter);
  const eventsByStatus = await Event.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const eventsByCategory = await Event.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const eventsByMode = await Event.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$mode", count: { $sum: 1 } } },
  ]);

  const avgAttendees = await Event.aggregate([
    { $match: { ...dateFilter, attendees: { $gt: 0 } } },
    { $group: { _id: null, avgAttendees: { $avg: "$attendees" } } },
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total: totalEvents,
        byStatus: eventsByStatus,
        byCategory: eventsByCategory,
        byMode: eventsByMode,
        avgAttendees: avgAttendees[0]?.avgAttendees || 0,
      },
      "Events analytics fetched successfully"
    )
  );
});

// Get Articles Analytics
const getArticlesAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const totalArticles = await Article.countDocuments(dateFilter);
  const publishedArticles = await Article.countDocuments({
    ...dateFilter,
    published: true,
  });

  const totalViews = await Article.aggregate([
    { $match: dateFilter },
    { $group: { _id: null, totalViews: { $sum: "$views" } } },
  ]);

  const articlesByCategory = await Article.aggregate([
    { $match: { ...dateFilter, published: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const topArticles = await Article.find({ ...dateFilter, published: true })
    .sort("-views")
    .limit(10)
    .select("title slug views category publishedDate");

  const avgReadTime = await Article.aggregate([
    { $match: dateFilter },
    { $group: { _id: null, avgReadTime: { $avg: "$readTime" } } },
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total: totalArticles,
        published: publishedArticles,
        totalViews: totalViews[0]?.totalViews || 0,
        byCategory: articlesByCategory,
        topArticles,
        avgReadTime: Math.round(avgReadTime[0]?.avgReadTime || 0),
      },
      "Articles analytics fetched successfully"
    )
  );
});

// Get Contacts Analytics
const getContactsAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  const totalContacts = await Contact.countDocuments(dateFilter);
  
  const contactsByStatus = await Contact.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const contactsByService = await Contact.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$service", count: { $sum: 1 } } },
  ]);

  const contactsByPriority = await Contact.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$priority", count: { $sum: 1 } } },
  ]);

  // Response time (average time to first response)
  const avgResponseTime = await Contact.aggregate([
    {
      $match: {
        ...dateFilter,
        respondedAt: { $exists: true },
      },
    },
    {
      $project: {
        responseTime: {
          $divide: [
            { $subtract: ["$respondedAt", "$createdAt"] },
            3600000, // Convert to hours
          ],
        },
      },
    },
    {
      $group: {
        _id: null,
        avgResponseTimeHours: { $avg: "$responseTime" },
      },
    },
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total: totalContacts,
        byStatus: contactsByStatus,
        byService: contactsByService,
        byPriority: contactsByPriority,
        avgResponseTimeHours: avgResponseTime[0]?.avgResponseTimeHours || 0,
      },
      "Contacts analytics fetched successfully"
    )
  );
});

// Get Growth Metrics
const getGrowthMetrics = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  // Events growth
  const eventsLast30Days = await Event.countDocuments({
    createdAt: { $gte: thirtyDaysAgo },
  });
  const eventsPrevious30Days = await Event.countDocuments({
    createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
  });

  // Articles growth
  const articlesLast30Days = await Article.countDocuments({
    createdAt: { $gte: thirtyDaysAgo },
  });
   articlesPrevious30Days = await Article.count
  const articlesPrevious30Days = await Article.countDocuments({
    createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
  });

  // Contacts growth
  const contactsLast30Days = await Contact.countDocuments({
    createdAt: { $gte: thirtyDaysAgo },
  });
  const contactsPrevious30Days = await Contact.countDocuments({
    createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
  });

  // Article views growth
  const viewsLast30Days = await Article.aggregate([
    {
      $match: {
        updatedAt: { $gte: thirtyDaysAgo },
      },
    },
    {
      $group: {
        _id: null,
        totalViews: { $sum: "$views" },
      },
    },
  ]);

  // Calculate growth percentages
  const calculateGrowth = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const growthMetrics = {
    events: {
      current: eventsLast30Days,
      previous: eventsPrevious30Days,
      growth: calculateGrowth(eventsLast30Days, eventsPrevious30Days),
    },
    articles: {
      current: articlesLast30Days,
      previous: articlesPrevious30Days,
      growth: calculateGrowth(articlesLast30Days, articlesPrevious30Days),
    },
    contacts: {
      current: contactsLast30Days,
      previous: contactsPrevious30Days,
      growth: calculateGrowth(contactsLast30Days, contactsPrevious30Days),
    },
    articleViews: {
      current: viewsLast30Days[0]?.totalViews || 0,
    },
  };

  return res
    .status(200)
    .json(
      new ApiResponse(200, growthMetrics, "Growth metrics fetched successfully")
    );
});

export {
  getDashboardStats,
  getEventsAnalytics,
  getArticlesAnalytics,
  getContactsAnalytics,
  getGrowthMetrics,
};