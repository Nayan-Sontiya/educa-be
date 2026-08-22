const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getCollegePosts,
  createPost,
  updatePost,
  deletePost,
  getPublicCommunityFeed,
  interactPost,
} = require("../controllers/collegePostController");

// Public student endpoints
router.get("/feed", getPublicCommunityFeed);
router.post("/:id/interact", protect, interactPost);

// College Admin endpoints
router.get("/admin", protect, roleCheck(["college_admin"]), getCollegePosts);
router.post("/", protect, roleCheck(["college_admin"]), createPost);
router.put("/:id", protect, roleCheck(["college_admin"]), updatePost);
router.delete("/:id", protect, roleCheck(["college_admin"]), deletePost);

module.exports = router;
