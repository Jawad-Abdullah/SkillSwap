// Handle swap requests and enforce who can change their status.
const db = require('../db/database');

const requestStatuses = ['accepted', 'rejected', 'completed'];
const maxMessageLength = 500;

function getRequestId(req, res) {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    res.status(400).json({ error: 'Request ID must be a positive whole number.' });
    return null;
  }

  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) {
    res.status(400).json({ error: 'Request ID is outside the allowed range.' });
    return null;
  }

  return id;
}

function createRequest(req, res, next) {
  const { skill_id: skillId, message } = req.body || {};
  const numericSkillId = Number(skillId);

  if (
    (typeof skillId !== 'number' && typeof skillId !== 'string')
    || !/^[1-9]\d*$/.test(String(skillId))
    || !Number.isSafeInteger(numericSkillId)
  ) {
    return res.status(400).json({ error: 'Choose a valid skill to request.' });
  }

  if (typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'A message is required.' });
  }

  if (message.trim().length > maxMessageLength) {
    return res.status(400).json({ error: `Message must be ${maxMessageLength} characters or fewer.` });
  }

  try {
    const skill = db.prepare('SELECT id, user_id FROM skills WHERE id = ?').get(numericSkillId);
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found.' });
    }

    if (skill.user_id === req.session.user.id) {
      return res.status(403).json({ error: 'You cannot request your own skill.' });
    }

    const result = db.prepare(`
      INSERT INTO swap_requests (sender_id, receiver_id, skill_id, message)
      VALUES (?, ?, ?, ?)
    `).run(req.session.user.id, skill.user_id, numericSkillId, message.trim());

    const request = getRequestDetails(result.lastInsertRowid);
    return res.status(201).json({ message: 'Swap request sent.', request });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'You already have a pending request for this skill.' });
    }

    return next(error);
  }
}

function getRequestDetails(id) {
  return db.prepare(`
    SELECT swap_requests.id, swap_requests.sender_id, swap_requests.receiver_id,
      swap_requests.skill_id, swap_requests.message, swap_requests.status,
      swap_requests.created_at, sender.name AS sender_name,
      receiver.name AS receiver_name, skills.title AS skill_title
    FROM swap_requests
    JOIN users AS sender ON sender.id = swap_requests.sender_id
    JOIN users AS receiver ON receiver.id = swap_requests.receiver_id
    JOIN skills ON skills.id = swap_requests.skill_id
    WHERE swap_requests.id = ?
  `).get(id);
}

function listRequests(req, res, next) {
  const { direction } = req.query;

  if (direction !== 'sent' && direction !== 'received') {
    return res.status(400).json({ error: 'Choose sent or received requests.' });
  }

  const userColumn = direction === 'sent' ? 'swap_requests.sender_id' : 'swap_requests.receiver_id';

  try {
    const requests = db.prepare(`
      SELECT swap_requests.id, swap_requests.sender_id, swap_requests.receiver_id,
        swap_requests.skill_id, swap_requests.message, swap_requests.status,
        swap_requests.created_at, sender.name AS sender_name,
        receiver.name AS receiver_name, skills.title AS skill_title,
        skills.category AS skill_category, skills.type AS skill_type,
        my_review.rating AS my_rating, my_review.comment AS my_comment,
        my_review.id AS my_review_id
      FROM swap_requests
      JOIN users AS sender ON sender.id = swap_requests.sender_id
      JOIN users AS receiver ON receiver.id = swap_requests.receiver_id
      JOIN skills ON skills.id = swap_requests.skill_id
      LEFT JOIN reviews AS my_review
        ON my_review.request_id = swap_requests.id
        AND my_review.reviewer_id = ?
      WHERE ${userColumn} = ?
      ORDER BY swap_requests.created_at DESC, swap_requests.id DESC
    `).all(req.session.user.id, req.session.user.id);

    return res.json({ requests });
  } catch (error) {
    return next(error);
  }
}

function updateRequestStatus(req, res, next) {
  const id = getRequestId(req, res);
  if (id === null) {
    return;
  }

  const { status } = req.body || {};
  if (typeof status !== 'string' || !requestStatuses.includes(status)) {
    return res.status(400).json({
      error: 'Status must be accepted, rejected, or completed.'
    });
  }

  try {
    const request = db.prepare(`
      SELECT id, sender_id, receiver_id, status
      FROM swap_requests
      WHERE id = ?
    `).get(id);

    if (!request) {
      return res.status(404).json({ error: 'Swap request not found.' });
    }

    const userId = req.session.user.id;
    if (status === 'accepted' || status === 'rejected') {
      if (request.receiver_id !== userId) {
        return res.status(403).json({ error: 'Only the skill owner can accept or reject this request.' });
      }

      if (request.status !== 'pending') {
        return res.status(409).json({ error: 'Only pending requests can be accepted or rejected.' });
      }

    } else {
      if (request.sender_id !== userId && request.receiver_id !== userId) {
        return res.status(403).json({ error: 'Only the people in this swap can complete it.' });
      }

      if (request.status !== 'accepted') {
        return res.status(409).json({ error: 'Only accepted requests can be completed.' });
      }

    }

    const result = db.prepare(`
      UPDATE swap_requests
      SET status = ?
      WHERE id = ? AND status = ?
    `).run(status, id, request.status);

    if (result.changes === 0) {
      return res.status(409).json({ error: 'This request has already changed. Refresh and try again.' });
    }

    return res.json({
      message: `Request ${status}.`,
      request: getRequestDetails(id)
    });
  } catch (error) {
    return next(error);
  }
}

function createReview(req, res, next) {
  const id = getRequestId(req, res);
  if (id === null) {
    return;
  }

  const { rating, comment } = req.body || {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5.' });
  }

  if (typeof comment !== 'string' || comment.trim().length === 0) {
    return res.status(400).json({ error: 'A comment is required.' });
  }

  if (comment.trim().length > 1000) {
    return res.status(400).json({ error: 'Comment must be 1000 characters or fewer.' });
  }

  try {
    const request = db.prepare(`
      SELECT id, sender_id, receiver_id, status
      FROM swap_requests
      WHERE id = ?
    `).get(id);

    if (!request) {
      return res.status(404).json({ error: 'Swap request not found.' });
    }

    const reviewerId = req.session.user.id;
    if (request.sender_id !== reviewerId && request.receiver_id !== reviewerId) {
      return res.status(403).json({ error: 'Only people in this swap can leave a review.' });
    }

    if (request.status !== 'completed') {
      return res.status(409).json({ error: 'Reviews are available after a swap is completed.' });
    }

    db.prepare(`
      INSERT INTO reviews (request_id, reviewer_id, rating, comment)
      VALUES (?, ?, ?, ?)
    `).run(id, reviewerId, rating, comment.trim());

    return res.status(201).json({ message: 'Review submitted.' });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'You have already reviewed this swap.' });
    }

    return next(error);
  }
}

module.exports = { createRequest, listRequests, updateRequestStatus, createReview };
