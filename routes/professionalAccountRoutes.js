// routes/professionalAccountRoutes.js — /api/account: Account settings for industry experts and counsellors.
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const { getAccount, updateContact, deleteAccount } = require("../controllers/professionalAccountController");

const professionalOnly = [protect, roleCheck(["industry_expert", "counsellor"])];

router.get("/", professionalOnly, getAccount);
router.put("/contact", professionalOnly, updateContact);
router.post("/delete", professionalOnly, deleteAccount);

module.exports = router;
