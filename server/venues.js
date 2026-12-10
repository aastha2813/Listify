const express = require("express");
const { requireAuth } = require("./auth");

function createVenueRouter(pool) {
  const router = express.Router();

  // Every venue route needs a logged-in user
  router.use(requireAuth);

  // ----------------------------------------
  // GET VENUES FOR THE LOGGED-IN FAMILY (task_count = pending tasks only)
  // ----------------------------------------
  router.get("/", async (req, res) => {
    try {
      const result = await pool.query(
        `
        SELECT
          c.category_id,
          c.category_name,
          COUNT(i.item_id)::INTEGER AS task_count
        FROM categories c
        LEFT JOIN items i
          ON i.category_id = c.category_id
          AND i.is_completed = false
        WHERE c.family_id = $1
        GROUP BY c.category_id, c.category_name
        ORDER BY c.category_id ASC
        `,
        [req.user.family_id]
      );

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching venues:", error);
      res.status(500).json({ message: "Failed to load venues" });
    }
  });

  // ----------------------------------------
  // CREATE A VENUE
  // ----------------------------------------
  router.post("/", async (req, res) => {
    try {
      const name = String(req.body.name || "").trim();

      if (!name) {
        return res.status(400).json({ message: "Venue name is required" });
      }

      if (name.length > 50) {
        return res.status(400).json({
          message: "Venue name must be 50 characters or fewer",
        });
      }

      // No icons: every venue is saved with the same placeholder value
      const result = await pool.query(
        `
        INSERT INTO categories (category_name, category_type, family_id)
        VALUES ($1, 'list', $2)
        RETURNING category_id, category_name
        `,
        [name, req.user.family_id]
      );

      res.status(201).json({ ...result.rows[0], task_count: 0 });
    } catch (error) {
      console.error("Error creating venue:", error);
      res.status(500).json({ message: "Failed to create venue" });
    }
  });

  // ----------------------------------------
  // RENAME A VENUE (only if it belongs to this family)
  // ----------------------------------------
  router.patch("/:id", async (req, res) => {
    try {
      const name = String(req.body.name || "").trim();

      if (!name) {
        return res.status(400).json({ message: "Venue name is required" });
      }

      const result = await pool.query(
        `
        UPDATE categories
        SET category_name = $1
        WHERE category_id = $2
          AND family_id = $3
        RETURNING category_id, category_name
        `,
        [name, req.params.id, req.user.family_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Venue not found" });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error renaming venue:", error);
      res.status(500).json({ message: "Failed to rename venue" });
    }
  });

  // ----------------------------------------
  // DELETE A VENUE (blocked while it still has lists)
  // ----------------------------------------
  router.delete("/:id", async (req, res) => {
    try {
      const venue = await pool.query(
        `
        SELECT category_id
        FROM categories
        WHERE category_id = $1
          AND family_id = $2
        `,
        [req.params.id, req.user.family_id]
      );

      if (venue.rows.length === 0) {
        return res.status(404).json({ message: "Venue not found" });
      }

      const lists = await pool.query(
        `SELECT COUNT(*)::INTEGER AS count FROM sub_lists WHERE category_id = $1`,
        [req.params.id]
      );

      if (lists.rows[0].count > 0) {
        return res.status(400).json({
          message: "This venue still has lists. Delete its lists first.",
        });
      }

      await pool.query(`DELETE FROM categories WHERE category_id = $1`, [
        req.params.id,
      ]);

      res.json({ message: "Venue deleted" });
    } catch (error) {
      console.error("Error deleting venue:", error);
      res.status(500).json({ message: "Failed to delete venue" });
    }
  });

  return router;
}

module.exports = { createVenueRouter };