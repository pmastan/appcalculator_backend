const express = require("express");

const {
  calculateExpression,
  getHistory,
  deleteHistoryItem,
  clearHistory,
  healthCheck,
} = require("../controllers/calculatorController");

const router = express.Router();

router.post("/calculate", calculateExpression);

router.get("/history", getHistory);

router.delete("/history/:id", deleteHistoryItem);

router.delete("/history", clearHistory);

router.get("/health", healthCheck);

module.exports = router;