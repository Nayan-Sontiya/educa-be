// routes/professionRoutes.js — public list of active professions (mounted at /api/professions)
const express = require("express");
const router = express.Router();
const { listActiveProfessions } = require("../controllers/admin/careerContentController");

router.get("/", listActiveProfessions);

module.exports = router;
