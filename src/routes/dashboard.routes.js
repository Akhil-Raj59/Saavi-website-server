import { Router } from "express";
import {
  getDashboardStats,
  getEventsAnalytics,
  getArticlesAnalytics,
  getContactsAnalytics,
  getGrowthMetrics,
} from "../controllers/dashboard.controller.js";
import { verifyJWT, isAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// All dashboard routes require admin authentication
router.use(verifyJWT, isAdmin);

router.route("/stats").get(getDashboardStats);
router.route("/analytics/events").get(getEventsAnalytics);
router.route("/analytics/articles").get(getArticlesAnalytics);
router.route("/analytics/contacts").get(getContactsAnalytics);
router.route("/growth").get(getGrowthMetrics);

export default router;