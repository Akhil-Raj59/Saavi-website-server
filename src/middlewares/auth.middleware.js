import jwt from "jsonwebtoken";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";

export const verifyJWT = asyncHandler(async (req, res, next) => {
  try {
    const token =
      req.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      throw new ApiError(401, "Unauthorized request");
    }

    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    const user = await User.findById(decodedToken?._id).select(
      "-password -refreshToken"
    );

    if (!user) {
      throw new ApiError(401, "Invalid Access Token");
    }

    if (!user.isActive) {
      throw new ApiError(403, "Account is deactivated");
    }

    req.user = user;
    next();
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid access token");
  }
});

// Check if user is admin
export const isAdmin = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "super-admin") {
    throw new ApiError(403, "Access denied. Admin privileges required.");
  }
  next();
});

// Check if user is super-admin
export const isSuperAdmin = asyncHandler(async (req, res, next) => {
  if (req.user.role !== "super-admin") {
    throw new ApiError(403, "Access denied. Super-admin privileges required.");
  }
  next();
});