import { Router } from "express";
import {
  createTestimonial,
  getAllTestimonials,
  getTestimonialById,
  updateTestimonial,
  deleteTestimonial,
  toggleTestimonialStatus,
  toggleFeaturedTestimonial,
  getFeaturedTestimonials,
} from "../controllers/testimonial.controller.js";
import { verifyJWT, isAdmin } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllTestimonials);
router.route("/featured").get(getFeaturedTestimonials);

// Protected routes (Admin only)
router
  .route("/")
  .post(verifyJWT, isAdmin, upload.single("avatar"), createTestimonial);

router
  .route("/:id")
  .get(verifyJWT, isAdmin, getTestimonialById)
  .put(verifyJWT, isAdmin, upload.single("avatar"), updateTestimonial)
  .delete(verifyJWT, isAdmin, deleteTestimonial);

router.route("/:id/toggle-status").patch(verifyJWT, isAdmin, toggleTestimonialStatus);
router.route("/:id/toggle-featured").patch(verifyJWT, isAdmin, toggleFeaturedTestimonial);

export default router;