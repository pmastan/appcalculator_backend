const pool = require("../config/db");

// POST /api/calculate
exports.calculateExpression = async (req, res) => {
  const { expression } = req.body;

  if (!expression || typeof expression !== "string") {
    return res.status(400).json({
      error: "Invalid expression",
    });
  }

  const safeExpr = expression.replace(/\s+/g, "");

  if (!/^[\d+\-*/().]+$/.test(safeExpr)) {
    return res.status(400).json({
      error: "Expression contains invalid characters",
    });
  }

  let result;

  try {
    result = Function(
      '"use strict"; return (' + safeExpr + ")"
    )();

    if (!isFinite(result)) {
      throw new Error("Invalid result");
    }

    result = parseFloat(
      result.toPrecision(12)
    ).toString();

  } catch {
    return res.status(400).json({
      error: "Cannot evaluate expression",
    });
  }

  try {
    await pool.execute(
      "INSERT INTO calculations (expression, result) VALUES (?, ?)",
      [expression, result]
    );

    res.json({
      result,
      saved: true,
    });

  } catch (dbErr) {
    console.error(dbErr.message);

    res.json({
      result,
      saved: false,
      warning: "Result not saved to DB",
    });
  }
};

// GET /api/history
exports.getHistory = async (req, res) => {
  const limit = Math.min(
    parseInt(req.query.limit) || 20,
    100
  );

  try {
    const [rows] = await pool.execute(
      `SELECT id, expression, result, created_at
       FROM calculations
       ORDER BY created_at DESC
       LIMIT ?`,
      [limit]
    );

    res.json(rows);

  } catch (err) {
    res.status(500).json({
      error: "Failed to fetch history",
    });
  }
};

// DELETE /api/history/:id
exports.deleteHistoryItem = async (req, res) => {
  const { id } = req.params;

  try {
    await pool.execute(
      "DELETE FROM calculations WHERE id = ?",
      [id]
    );

    res.json({
      deleted: true,
    });

  } catch (err) {
    res.status(500).json({
      error: "Failed to delete record",
    });
  }
};

// DELETE /api/history
exports.clearHistory = async (req, res) => {
  try {
    await pool.execute("TRUNCATE TABLE calculations");

    res.json({
      cleared: true,
    });

  } catch (err) {
    res.status(500).json({
      error: "Failed to clear history",
    });
  }
};

// Health Check
exports.healthCheck = (req, res) => {
  res.json({
    status: "ok",
  });
};