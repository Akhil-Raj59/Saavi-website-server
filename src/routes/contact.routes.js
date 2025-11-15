import { Router } from "express";
import {
  submitContactForm,
  getAllContactSubmissions,
  getContactById,
  updateContactStatus,
  deleteContact,
  markAsSpam,
  getContactStats,
} from "../controllers/contact.controller.js";
import { verifyJWT, isAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// Public route
router.route("/").post(submitContactForm);

// Protected routes (Admin only)
router.route("/").get(verifyJWT, isAdmin, getAllContactSubmissions);
router.route("/stats").get(verifyJWT, isAdmin, getContactStats);
router
  .route("/:id")
  .get(verifyJWT, isAdmin, getContactById)
  .put(verifyJWT, isAdmin, updateContactStatus)
  .delete(verifyJWT, isAdmin, deleteContact);

router.route("/:id/spam").patch(verifyJWT, isAdmin, markAsSpam);

export default router;