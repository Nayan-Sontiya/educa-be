const CollegePost = require("../models/CollegePost");
const College = require("../models/College");

/** GET /api/college-posts/admin - Admin list posts & feed analytics */
exports.getCollegePosts = async (req, res) => {
  try {
    const userId = req.user._id;
    const college = await College.findOne({ createdBy: userId });

    if (!college) {
      return res.status(404).json({ success: false, message: "College profile not found." });
    }

    const { status, category, search } = req.query || {};
    const query = { collegeId: college._id };

    if (status && status !== "All") {
      query.status = status.toLowerCase();
    }

    if (category && category !== "All") {
      query.category = category;
    }

    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ title: regex }, { description: regex }];
    }

    const posts = await CollegePost.find(query).sort({ publishedAt: -1, createdAt: -1 });

    // Analytics Aggregation
    const allCollegePosts = await CollegePost.find({ collegeId: college._id });
    let totalViews = 0;
    let totalLikes = 0;
    let totalSaves = 0;

    allCollegePosts.forEach((p) => {
      totalViews += p.viewsCount || 0;
      totalLikes += p.likesCount || 0;
      totalSaves += p.savesCount || 0;
    });

    res.json({
      success: true,
      data: posts,
      analytics: {
        totalPosts: allCollegePosts.length,
        totalViews,
        totalLikes,
        totalSaves,
      },
    });
  } catch (err) {
    console.error("getCollegePosts error:", err);
    res.status(500).json({ success: false, message: "Unable to load community posts." });
  }
};

/** POST /api/college-posts - Create new post */
exports.createPost = async (req, res) => {
  try {
    const userId = req.user._id;
    const college = await College.findOne({ createdBy: userId });

    if (!college) {
      return res.status(404).json({ success: false, message: "College profile not found." });
    }

    const { title, description, category, status, images, videoUrl } = req.body || {};

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields before publishing.",
      });
    }

    if (title.trim().length > 150) {
      return res.status(400).json({ success: false, message: "Post title cannot exceed 150 characters." });
    }

    if (description.trim().length > 5000) {
      return res.status(400).json({ success: false, message: "Post description cannot exceed 5000 characters." });
    }

    const post = await CollegePost.create({
      collegeId: college._id,
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      status: status === "draft" ? "draft" : "published",
      images: Array.isArray(images) ? images : [],
      videoUrl: videoUrl ? String(videoUrl).trim() : "",
      publishedAt: status === "draft" ? null : new Date(),
    });

    res.status(201).json({
      success: true,
      data: post,
      message: status === "draft" ? "Post saved as draft!" : "Post published successfully to Community Feed!",
    });
  } catch (err) {
    console.error("createPost error:", err);
    res.status(500).json({ success: false, message: "Unable to save your post. Please check your connection and try again." });
  }
};

/** PUT /api/college-posts/:id - Edit post */
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const college = await College.findOne({ createdBy: userId });

    if (!college) {
      return res.status(404).json({ success: false, message: "College profile not found." });
    }

    const post = await CollegePost.findOne({ _id: id, collegeId: college._id });
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    const { title, description, category, status, images, videoUrl } = req.body || {};

    if (title !== undefined) post.title = title.trim();
    if (description !== undefined) post.description = description.trim();
    if (category !== undefined) post.category = category.trim();
    if (status !== undefined) {
      post.status = status;
      if (status === "published" && !post.publishedAt) {
        post.publishedAt = new Date();
      }
    }
    if (images !== undefined && Array.isArray(images)) post.images = images;
    if (videoUrl !== undefined) post.videoUrl = videoUrl.trim();

    await post.save();

    res.json({
      success: true,
      data: post,
      message: "Post updated successfully!",
    });
  } catch (err) {
    console.error("updatePost error:", err);
    res.status(500).json({ success: false, message: "Unable to update post." });
  }
};

/** DELETE /api/college-posts/:id - Delete post */
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const college = await College.findOne({ createdBy: userId });

    if (!college) {
      return res.status(404).json({ success: false, message: "College profile not found." });
    }

    const post = await CollegePost.findOneAndDelete({ _id: id, collegeId: college._id });
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    res.json({ success: true, message: "Post deleted successfully." });
  } catch (err) {
    console.error("deletePost error:", err);
    res.status(500).json({ success: false, message: "Could not delete post." });
  }
};

/** GET /api/college-posts/feed - Public Student Feed */
exports.getPublicCommunityFeed = async (req, res) => {
  try {
    const { category, collegeId } = req.query || {};
    const query = { status: "published" };

    if (category && category !== "All") query.category = category;
    if (collegeId) query.collegeId = collegeId;

    const posts = await CollegePost.find(query)
      .populate("collegeId", "name officialEmail city state logo verificationStatus")
      .sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (err) {
    console.error("getPublicCommunityFeed error:", err);
    res.status(500).json({ success: false, message: "Could not fetch community feed." });
  }
};

/** POST /api/college-posts/:id/interact - Student Like / Save / View */
exports.interactPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // action: "like" | "save" | "view"
    const userId = req.user._id;

    const post = await CollegePost.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found." });
    }

    if (action === "view") {
      post.viewsCount = (post.viewsCount || 0) + 1;
    } else if (action === "like") {
      const idx = post.likedUserIds.indexOf(userId);
      if (idx >= 0) {
        post.likedUserIds.splice(idx, 1);
        post.likesCount = Math.max(0, (post.likesCount || 0) - 1);
      } else {
        post.likedUserIds.push(userId);
        post.likesCount = (post.likesCount || 0) + 1;
      }
    } else if (action === "save") {
      const idx = post.savedUserIds.indexOf(userId);
      if (idx >= 0) {
        post.savedUserIds.splice(idx, 1);
        post.savesCount = Math.max(0, (post.savesCount || 0) - 1);
      } else {
        post.savedUserIds.push(userId);
        post.savesCount = (post.savesCount || 0) + 1;
      }
    }

    await post.save();

    res.json({
      success: true,
      data: {
        likesCount: post.likesCount,
        savesCount: post.savesCount,
        viewsCount: post.viewsCount,
        isLiked: post.likedUserIds.includes(userId),
        isSaved: post.savedUserIds.includes(userId),
      },
    });
  } catch (err) {
    console.error("interactPost error:", err);
    res.status(500).json({ success: false, message: "Could not record interaction." });
  }
};
