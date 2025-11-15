import { Router } from "express";
import {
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
} from "../controllers/article.controller.js";
import { verifyJWT, isAdmin } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllArticles);
router.route("/search").get(searchArticles);
router.route("/featured").get(getFeaturedArticles);
router.route("/popular").get(getPopularArticles);
router.route("/latest").get(getLatestArticles);
router.route("/category/:category").get(getArticlesByCategory);
router.route("/tag/:tag").get(getArticlesByTag);
router.route("/:slug").get(getArticleBySlug);
router.route("/:slug/view").patch(incrementArticleViews);

// Protected routes (Admin only)
router
  .route("/")
  .post(verifyJWT, isAdmin, upload.single("featuredImage"), createArticle);

router
  .route("/:id")
  .put(verifyJWT, isAdmin, upload.single("featuredImage"), updateArticle)
  .delete(verifyJWT, isAdmin, deleteArticle);

router.route("/:id/publish").patch(verifyJWT, isAdmin, togglePublishArticle);
router.route("/:id/featured").patch(verifyJWT, isAdmin, toggleFeaturedArticle);

export default router;