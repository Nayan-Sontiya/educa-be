// routes/accountDeletionRequestRoutes.js — parents' and teachers' requests to delete their account.
// School admins decide their own school's requests; the super admin sees all (mounted at /api/account-deletion-requests).
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/accountDeletionController");

router.use(protect, roleCheck(["school_admin", "admin"]));
router.get("/", c.listRequests);
router.post("/:id/complete", c.completeRequest);
router.post("/:id/decline", c.declineRequest);

module.exports = router;
