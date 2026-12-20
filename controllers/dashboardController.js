// Summarize SkillSwap activity and the highest-rated members.
const db = require('../db/database');

function getDashboard(req, res, next) {
  try {
    const totals = db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM skills) AS total_skills,
        (
          SELECT COUNT(*)
          FROM swap_requests
          WHERE status = 'completed'
        ) AS total_completed_swaps
    `).get();

    const topRatedUsers = db.prepare(`
      SELECT users.id, users.name,
        AVG(rated_reviews.rating) AS average_rating,
        COUNT(rated_reviews.review_id) AS review_count
      FROM users
      JOIN (
        SELECT reviews.id AS review_id, reviews.rating,
          CASE
            WHEN swap_requests.sender_id = reviews.reviewer_id
              THEN swap_requests.receiver_id
            ELSE swap_requests.sender_id
          END AS reviewed_user_id
        FROM reviews
        JOIN swap_requests ON swap_requests.id = reviews.request_id
        WHERE swap_requests.status = 'completed'
      ) AS rated_reviews ON rated_reviews.reviewed_user_id = users.id
      GROUP BY users.id, users.name
      ORDER BY average_rating DESC, review_count DESC, users.name COLLATE NOCASE ASC
      LIMIT 5
    `).all();

    const trendingCategories = db.prepare(`
      SELECT category, COUNT(*) AS skill_count
      FROM skills
      GROUP BY category
      ORDER BY skill_count DESC, category COLLATE NOCASE ASC
      LIMIT 5
    `).all();

    return res.json({ totals, topRatedUsers, trendingCategories });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboard };
