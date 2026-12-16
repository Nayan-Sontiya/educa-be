// controllers/admin/profileReviewsController.js
// Super admin: read the reviews students wrote about an industry expert or counsellor, and hide abusive ones.
const mongoose = require("mongoose");
const ProfileReview = require("../../models/ProfileReview");
const reviews = require("../../utils/profileReviews");

/** GET /api/admin/profile-reviews?targetType=expert&targetId= — every review, hidden ones included */
exports.listReviews = async (req, res) => {
  try {
    const { targetType, targetId } = req.query || {};
    if (!reviews.TARGET_MODELS[targetType] || !mongoose.isValidObjectId(targetId)) {
      return res.status(400).json({ success: false, message: "targetType (expert or counsellor) and a valid targetId are required." });
    }
    const [docs, rating] = await Promise.all([
      ProfileReview.find({ targetType, targetId }).sort({ createdAt: -1 }).lean(),
      reviews.ratingSummary(targetType, targetId),
    ]);
    res.json({
      success: true,
      data: {
        rating,
        reviews: docs.map((r) => ({
          reviewId: r._id,
          reviewerName: r.reviewerName,
          reviewerClass: r.reviewerClass || "",
          rating: r.rating,
          text: r.text || "",
          status: r.status,
          hiddenAt: r.hiddenAt || null,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        })),
      },
    });
  } catch (err) {
    console.error("admin listReviews error:", err);
    res.status(500).json({ success: false, message: "Could not load reviews." });
  }
};

/** PUT /api/admin/profile-reviews/:reviewId/status { status: "hidden" | "visible" } */
exports.setStatus = async (req, res) => {
  try {
    const r = await reviews.setReviewStatus(req.params.reviewId, req.body?.status, req.user._id || req.user.id);
    res.json({ success: true, message: r.status === "hidden" ? "Review hidden from students." : "Review shown to students again.", data: { reviewId: r._id, status: r.status } });
  } catch (err) {
    if (err instanceof reviews.ReviewError) return res.status(err.status).json({ success: false, message: err.message });
    console.error("admin setReviewStatus error:", err);
    res.status(500).json({ success: false, message: "Could not update the review." });
  }
};
