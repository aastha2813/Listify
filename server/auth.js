const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

function makeToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not set on the server");
  }

  return jwt.sign(
    {
      user_id: user.user_id,
      family_id: user.family_id,
      username: user.username,
    },
    process.env.JWT_SECRET,
    { expiresIn: "30d" }
  );
}

// Middleware: protects any route that needs a logged-in user
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in first" });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: "Server is not configured" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }
}

function createAuthRouter(pool) {
  const router = express.Router();

  // ----------------------------------------
  // SIGN UP: username + password, creates a NEW family with its own code
  // ----------------------------------------
  router.post("/signup", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          message: "Username and password are required",
        });
      }

      const cleanUsername = String(username).trim().toLowerCase();

      if (!USERNAME_PATTERN.test(cleanUsername)) {
        return res.status(400).json({
          message:
            "Username must be 3 to 20 characters: letters, numbers or underscore",
        });
      }

      if (String(password).length < 6) {
        return res.status(400).json({
          message: "Password must be at least 6 characters",
        });
      }

      const existing = await pool.query(
        `SELECT 1 FROM users WHERE username = $1`,
        [cleanUsername]
      );

      if (existing.rows.length > 0) {
        return res.status(409).json({
          message: "That username is already taken",
        });
      }

      // Random 8-character family code, for example 3FA91C0B
      const familyCode = crypto.randomBytes(4).toString("hex").toUpperCase();

      const familyResult = await pool.query(
        `
        INSERT INTO families (family_name, family_code)
        VALUES ($1, $2)
        RETURNING family_id, family_code
        `,
        [`${cleanUsername}'s Family`, familyCode]
      );

      const family = familyResult.rows[0];
      const passwordHash = await bcrypt.hash(String(password), 10);

      const result = await pool.query(
        `
        INSERT INTO users (family_id, username, password_hash)
        VALUES ($1, $2, $3)
        RETURNING user_id, family_id, username
        `,
        [family.family_id, cleanUsername, passwordHash]
      );

      const user = {
        ...result.rows[0],
        family_code: family.family_code,
      };

      res.status(201).json({
        token: makeToken(user),
        user,
      });
    } catch (error) {
      console.error("Error signing up:", error);

      res.status(500).json({
        message: "Sign up failed",
        error: error.message,
      });
    }
  });

  // ----------------------------------------
  // LOG IN: family code + username + password
  // ----------------------------------------
  router.post("/login", async (req, res) => {
    try {
      const { family_code, username, password } = req.body;

      if (!family_code || !username || !password) {
        return res.status(400).json({
          message: "Family code, username and password are required",
        });
      }

      const result = await pool.query(
        `
        SELECT
          u.user_id,
          u.family_id,
          u.username,
          u.password_hash,
          f.family_code
        FROM users u
        JOIN families f ON f.family_id = u.family_id
        WHERE f.family_code = $1
          AND u.username = $2
        `,
        [
          String(family_code).trim().toUpperCase(),
          String(username).trim().toLowerCase(),
        ]
      );

      // Same message whether the code, username or password is wrong
      const invalid = () =>
        res.status(401).json({
          message: "Wrong family code, username or password",
        });

      if (result.rows.length === 0) {
        return invalid();
      }

      const row = result.rows[0];
      const passwordOk = await bcrypt.compare(
        String(password),
        row.password_hash
      );

      if (!passwordOk) {
        return invalid();
      }

      const user = {
        user_id: row.user_id,
        family_id: row.family_id,
        username: row.username,
        family_code: row.family_code,
      };

      res.json({
        token: makeToken(user),
        user,
      });
    } catch (error) {
      console.error("Error logging in:", error);

      res.status(500).json({
        message: "Log in failed",
        error: error.message,
      });
    }
  });

  // ----------------------------------------
  // CURRENT USER: checks the token and returns the user
  // ----------------------------------------
  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}

module.exports = { createAuthRouter, requireAuth };