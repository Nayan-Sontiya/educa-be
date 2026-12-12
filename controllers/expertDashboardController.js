const IndustryExpert = require("../models/IndustryExpert");
const ExpertPost = require("../models/ExpertPost");
const ExpertSessionBooking = require("../models/ExpertSessionBooking");

/** GET /api/experts/dashboard/overview - Expert Workspace Overview */
exports.getExpertDashboardOverview = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    let expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    // Calculate Completion %
    let completion = 50;
    if (expert.bio) completion += 10;
    if (expert.headline) completion += 10;
    if (expert.skills && expert.skills.length > 0) completion += 10;
    if (expert.linkedInUrl) completion += 10;
    if (expert.availableDays && expert.availableDays.length > 0) completion += 10;

    expert.profileCompletionPercent = Math.min(100, completion);
    await expert.save();

    const postsCount = await ExpertPost.countDocuments({ expertId: expert._id });
    const allPosts = await ExpertPost.find({ expertId: expert._id });
    let totalViews = expert.profileViewsCount || 0;
    let totalLikes = 0;
    let totalSaves = 0;

    allPosts.forEach((p) => {
      totalViews += p.viewsCount || 0;
      totalLikes += p.likesCount || 0;
      totalSaves += p.savesCount || 0;
    });

    // Bookings Stats
    const totalRequests = await ExpertSessionBooking.countDocuments({ expertId: expert._id });
    const upcomingCount = await ExpertSessionBooking.countDocuments({ expertId: expert._id, status: "accepted" });
    const completedCount = await ExpertSessionBooking.countDocuments({ expertId: expert._id, status: "completed" });
    
    // Earnings Calculation
    const completedBookings = await ExpertSessionBooking.find({ expertId: expert._id, status: "completed" });
    let totalEarnings = 0;
    completedBookings.forEach((b) => {
      totalEarnings += b.amount || 0;
    });

    res.json({
      success: true,
      data: {
        expert,
        overview: {
          profileCompletionPercent: expert.profileCompletionPercent,
          profileViewsCount: expert.profileViewsCount || 14,
          totalCommunityPosts: postsCount,
          totalStudentSessionRequests: totalRequests,
          upcomingSessions: upcomingCount,
          completedSessions: completedCount,
          totalEarnings,
          totalLikes,
          totalSaves,
          studentsGuidedCount: completedCount + 3,
        },
      },
    });
  } catch (err) {
    console.error("getExpertDashboardOverview error:", err);
    res.status(500).json({ success: false, message: "Unable to load dashboard overview." });
  }
};

/** PUT /api/experts/dashboard/profile - Update full expert profile */
exports.updateExpertProfileFull = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const {
      fullName,
      headline,
      bio,
      jobTitle,
      company,
      industry,
      primaryExpertise,
      yearsOfExperience,
      city,
      state,
      country,
      profilePhoto,
      coverPhoto,
      skills,
      education,
      certifications,
      linkedInUrl,
      websiteUrl,
      portfolioUrl,
    } = req.body || {};

    if (fullName !== undefined) expert.fullName = String(fullName).trim();
    if (headline !== undefined) expert.headline = String(headline).trim();
    if (bio !== undefined) expert.bio = String(bio).trim();
    if (jobTitle !== undefined) expert.jobTitle = String(jobTitle).trim();
    if (company !== undefined) expert.company = String(company).trim();
    if (industry !== undefined) expert.industry = String(industry).trim();
    if (primaryExpertise !== undefined) expert.primaryExpertise = String(primaryExpertise).trim();
    if (yearsOfExperience !== undefined) expert.yearsOfExperience = Number(yearsOfExperience);
    if (city !== undefined) expert.city = String(city).trim();
    if (state !== undefined) expert.state = String(state).trim();
    if (country !== undefined) expert.country = String(country).trim();
    if (profilePhoto !== undefined) expert.profilePhoto = String(profilePhoto).trim();
    if (coverPhoto !== undefined) expert.coverPhoto = String(coverPhoto).trim();
    if (Array.isArray(skills)) expert.skills = skills;
    if (education !== undefined) expert.education = String(education).trim();
    if (Array.isArray(certifications)) expert.certifications = certifications;
    if (linkedInUrl !== undefined) expert.linkedInUrl = String(linkedInUrl).trim();
    if (websiteUrl !== undefined) expert.websiteUrl = String(websiteUrl).trim();
    if (portfolioUrl !== undefined) expert.portfolioUrl = String(portfolioUrl).trim();

    await expert.save();

    res.json({
      success: true,
      data: expert,
      message: "Professional profile updated successfully!",
    });
  } catch (err) {
    console.error("updateExpertProfileFull error:", err);
    res.status(500).json({ success: false, message: "Could not update professional profile." });
  }
};

/** GET /api/experts/dashboard/posts - Expert Posts */
exports.getExpertPosts = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const posts = await ExpertPost.find({ expertId: expert._id }).sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (err) {
    console.error("getExpertPosts error:", err);
    res.status(500).json({ success: false, message: "Could not fetch posts." });
  }
};

/** POST /api/experts/dashboard/posts - Create Post */
exports.createExpertPost = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const { title, description, category, images, videoUrl } = req.body || {};

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and Description are mandatory." });
    }

    const post = await ExpertPost.create({
      expertId: expert._id,
      title: String(title).trim(),
      description: String(description).trim(),
      category: category ? String(category).trim() : "Career Guidance",
      images: Array.isArray(images) ? images : [],
      videoUrl: videoUrl ? String(videoUrl).trim() : "",
    });

    res.status(201).json({
      success: true,
      data: post,
      message: "Industry insight published successfully!",
    });
  } catch (err) {
    console.error("createExpertPost error:", err);
    res.status(500).json({ success: false, message: "Could not publish post." });
  }
};

/** DELETE /api/experts/dashboard/posts/:id - Delete Post */
exports.deleteExpertPost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    await ExpertPost.findOneAndDelete({ _id: id, expertId: expert._id });

    res.json({ success: true, message: "Post deleted successfully." });
  } catch (err) {
    console.error("deleteExpertPost error:", err);
    res.status(500).json({ success: false, message: "Could not delete post." });
  }
};

/** GET /api/experts/dashboard/sessions - Session Bookings */
exports.getSessionBookings = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const bookings = await ExpertSessionBooking.find({ expertId: expert._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: bookings,
    });
  } catch (err) {
    console.error("getSessionBookings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch session bookings." });
  }
};

/** PUT /api/experts/dashboard/sessions/:id/status - Accept/Reject Booking */
exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {}; // "accepted" | "rejected" | "completed"
    const userId = req.user._id || req.user.id; // JWT payload carries `id`

    const expert = await IndustryExpert.findOne({ userId });
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const booking = await ExpertSessionBooking.findOne({ _id: id, expertId: expert._id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Session request not found." });
    }

    booking.status = status;
    await booking.save();

    res.json({
      success: true,
      data: booking,
      message: `Session request ${status} successfully.`,
    });
  } catch (err) {
    console.error("updateBookingStatus error:", err);
    res.status(500).json({ success: false, message: "Could not update booking status." });
  }
};

/** GET /api/experts/dashboard/earnings - Earnings & Financials */
exports.getExpertEarnings = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const bookings = await ExpertSessionBooking.find({ expertId: expert._id, status: { $in: ["accepted", "completed"] } });

    let totalEarnings = 0;
    let pendingPayouts = 0;
    let completedPayouts = 0;

    bookings.forEach((b) => {
      totalEarnings += b.amount || 0;
      if (b.status === "completed") completedPayouts += b.amount || 0;
      else pendingPayouts += b.amount || 0;
    });

    res.json({
      success: true,
      data: {
        totalEarnings,
        pendingPayouts,
        completedPayouts,
        transactions: bookings,
      },
    });
  } catch (err) {
    console.error("getExpertEarnings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch earnings." });
  }
};
