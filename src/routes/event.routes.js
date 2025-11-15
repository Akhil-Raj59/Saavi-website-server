import { Router } from "express";
import {
  createEvent,
  getAllEvents,
  getEventBySlug,
  updateEvent,
  deleteEvent,
  toggleEventStatus,
  toggleFeaturedEvent,
  getUpcomingEvents,
  getFeaturedEvents,
} from "../controllers/event.controller.js";
import { verifyJWT, isAdmin } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllEvents);
router.route("/upcoming").get(getUpcomingEvents);
router.route("/featured").get(getFeaturedEvents);
router.route("/:slug").get(getEventBySlug);

// Protected routes (Admin only)
router.route("/").post(verifyJWT, isAdmin, upload.single("image"), createEvent);
router
  .route("/:id")
  .put(verifyJWT, isAdmin, upload.single("image"), updateEvent)
  .delete(verifyJWT, isAdmin, deleteEvent);

router.route("/:id/status").patch(verifyJWT, isAdmin, toggleEventStatus);
router.route("/:id/featured").patch(verifyJWT, isAdmin, toggleFeaturedEvent);

export default router;