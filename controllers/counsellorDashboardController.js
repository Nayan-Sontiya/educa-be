const Counsellor = require("../models/Counsellor");
const CounsellorPost = require("../models/CounsellorPost");
const { professionalCounts } = require("../utils/bookingService");

/** GET /api/counsellors/dashboard/overview - Workspace Overview */
exports.getCounsellorDashboardOverview = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    let counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    // Calculate Completion %
    let completion = 50;
    if (counsellor.bio) completion += 10;
    if (counsellor.headline) completion += 10;
    if (counsellor.specialisations && counsellor.specialisations.length > 0) completion += 10;
    if (counsellor.linkedInUrl) completion += 10;
    if (counsellor.availableDays && counsellor.availableDays.length > 0) completion += 10;

    counsellor.profileCompletionPercent = Math.min(100, completion);
    await counsellor.save();

    const postsCount = await CounsellorPost.countDocuments({ counsellorId: counsellor._id });
    const allPosts = await CounsellorPost.find({ counsellorId: counsellor._id });
    let totalViews = counsellor.profileViewsCount || 0;
    let totalLikes = 0;
    let totalSaves = 0;

    allPosts.forEach((p) => {
      totalViews += p.viewsCount || 0;
      totalLikes += p.likesCount || 0;
      totalSaves += p.savesCount || 0;
    });

    const sessions = await professionalCounts(counsellor.userId);

    res.json({
      success: true,
      data: {
        counsellor,
        overview: {
          profileCompletionPercent: counsellor.profileCompletionPercent,
          profileViewsCount: counsellor.profileViewsCount || 0,
          totalCommunityPosts: postsCount,
          totalLikes,
          totalSaves,
          ...sessions,
        },
      },
    });
  } catch (err) {
    console.error("getCounsellorDashboardOverview error:", err);
    res.status(500).json({ success: false, message: "Unable to load dashboard overview." });
  }
};

/** PUT /api/counsellors/dashboard/profile - Update full profile */
exports.updateCounsellorProfileFull = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    const {
      fullName,
      headline,
      bio,
      qualification,
      organisation,
      yearsOfExperience,
      specialisations,
      languages,
      city,
      state,
      country,
      profilePhoto,
      coverPhoto,
      linkedInUrl,
      websiteUrl,
    } = req.body || {};

    if (fullName !== undefined) counsellor.fullName = String(fullName).trim();
    if (headline !== undefined) counsellor.headline = String(headline).trim();
    if (bio !== undefined) counsellor.bio = String(bio).trim();
    if (qualification !== undefined) counsellor.qualification = String(qualification).trim();
    if (organisation !== undefined) counsellor.organisation = String(organisation).trim();
    if (yearsOfExperience !== undefined) counsellor.yearsOfExperience = Number(yearsOfExperience);
    if (Array.isArray(specialisations)) counsellor.specialisations = specialisations;
    if (Array.isArray(languages)) counsellor.languages = languages;
    if (city !== undefined) counsellor.city = String(city).trim();
    if (state !== undefined) counsellor.state = String(state).trim();
    if (country !== undefined) counsellor.country = String(country).trim();
    if (profilePhoto !== undefined) counsellor.profilePhoto = String(profilePhoto).trim();
    if (coverPhoto !== undefined) counsellor.coverPhoto = String(coverPhoto).trim();
    if (linkedInUrl !== undefined) counsellor.linkedInUrl = String(linkedInUrl).trim();
    if (websiteUrl !== undefined) counsellor.websiteUrl = String(websiteUrl).trim();

    await counsellor.save();

    res.json({
      success: true,
      data: counsellor,
      message: "Professional profile updated successfully!",
    });
  } catch (err) {
    console.error("updateCounsellorProfileFull error:", err);
    res.status(500).json({ success: false, message: "Could not update profile." });
  }
};

/** GET /api/counsellors/dashboard/posts - Community Posts */
exports.getCounsellorPosts = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    const posts = await CounsellorPost.find({ counsellorId: counsellor._id }).sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (err) {
    console.error("getCounsellorPosts error:", err);
    res.status(500).json({ success: false, message: "Could not fetch posts." });
  }
};

/** POST /api/counsellors/dashboard/posts - Create Post */
exports.createCounsellorPost = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    const { title, description, category, images, videoUrl } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and Description are mandatory." });
    }

    const post = await CounsellorPost.create({
      counsellorId: counsellor._id,
      title: String(title).trim(),
      description: String(description).trim(),
      category: category ? String(category).trim() : "Academic Planning",
      images: Array.isArray(images) ? images : [],
      videoUrl: videoUrl ? String(videoUrl).trim() : "",
    });

    res.status(201).json({
      success: true,
      data: post,
      message: "Guidance post published successfully!",
    });
  } catch (err) {
    console.error("createCounsellorPost error:", err);
    res.status(500).json({ success: false, message: "Could not publish post." });
  }
};

/** DELETE /api/counsellors/dashboard/posts/:id - Delete Post */
exports.deleteCounsellorPost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    await CounsellorPost.findOneAndDelete({ _id: id, counsellorId: counsellor._id });

    res.json({ success: true, message: "Post deleted successfully." });
  } catch (err) {
    console.error("deleteCounsellorPost error:", err);
    res.status(500).json({ success: false, message: "Could not delete post." });
  }
};
