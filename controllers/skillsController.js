// Find, create, update, and remove skills in the local database.
const db = require('../db/database');

const skillTypes = ['offer', 'want'];
const maxTitleLength = 120;
const maxDescriptionLength = 2000;
const maxCategoryLength = 50;

function getSkillId(req, res) {
  if (!/^[1-9]\d*$/.test(req.params.id)) {
    res.status(400).json({ error: 'Skill ID must be a positive whole number.' });
    return null;
  }

  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) {
    res.status(400).json({ error: 'Skill ID is outside the allowed range.' });
    return null;
  }

  return id;
}

function validateSkill(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Provide skill details as a JSON object.' };
  }

  const { title, description, category, type } = body;

  if (typeof title !== 'string' || title.trim().length === 0) {
    return { error: 'Skill title is required.' };
  }

  if (title.trim().length > maxTitleLength) {
    return { error: `Skill title must be ${maxTitleLength} characters or fewer.` };
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    return { error: 'Skill description is required.' };
  }

  if (description.trim().length > maxDescriptionLength) {
    return { error: `Skill description must be ${maxDescriptionLength} characters or fewer.` };
  }

  if (typeof category !== 'string' || category.trim().length === 0) {
    return { error: 'Skill category is required.' };
  }

  if (category.trim().length > maxCategoryLength) {
    return { error: `Skill category must be ${maxCategoryLength} characters or fewer.` };
  }

  if (typeof type !== 'string' || !skillTypes.includes(type)) {
    return { error: 'Skill type must be either offer or want.' };
  }

  return {
    values: [title.trim(), description.trim(), category.trim(), type]
  };
}

function listSkills(req, res, next) {
  const { keyword, category, type } = req.query;

  if (keyword !== undefined && typeof keyword !== 'string') {
    return res.status(400).json({ error: 'Search keyword must be text.' });
  }

  if (keyword && keyword.trim().length > 100) {
    return res.status(400).json({ error: 'Search keyword must be 100 characters or fewer.' });
  }

  if (category !== undefined && typeof category !== 'string') {
    return res.status(400).json({ error: 'Category filter must be text.' });
  }

  if (category && category.trim().length > maxCategoryLength) {
    return res.status(400).json({ error: `Category filter must be ${maxCategoryLength} characters or fewer.` });
  }

  if (type !== undefined && !skillTypes.includes(type)) {
    return res.status(400).json({ error: 'Type filter must be either offer or want.' });
  }

  const conditions = [];
  const values = [];

  if (keyword && keyword.trim()) {
    conditions.push("instr(lower(skills.title || ' ' || skills.description), lower(?)) > 0");
    values.push(keyword.trim());
  }

  if (category && category.trim()) {
    conditions.push('skills.category = ?');
    values.push(category.trim());
  }

  if (type) {
    conditions.push('skills.type = ?');
    values.push(type);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const query = `
    SELECT skills.id, skills.user_id, skills.title, skills.description,
      skills.category, skills.type, skills.created_at, users.name AS owner_name
    FROM skills
    JOIN users ON users.id = skills.user_id
    ${whereClause}
    ORDER BY skills.created_at DESC, skills.id DESC
  `;

  try {
    const skills = db.prepare(query).all(...values).map((skill) => ({
      ...skill,
      is_owner: Boolean(req.session.user && req.session.user.id === skill.user_id)
    }));

    return res.json({ skills });
  } catch (error) {
    return next(error);
  }
}

function getSkill(req, res, next) {
  const id = getSkillId(req, res);
  if (id === null) {
    return;
  }

  try {
    const skill = db.prepare(`
      SELECT skills.id, skills.user_id, skills.title, skills.description,
        skills.category, skills.type, skills.created_at, users.name AS owner_name
      FROM skills
      JOIN users ON users.id = skills.user_id
      WHERE skills.id = ?
    `).get(id);

    if (!skill) {
      return res.status(404).json({ error: 'Skill not found.' });
    }

    skill.is_owner = Boolean(req.session.user && req.session.user.id === skill.user_id);
    return res.json({ skill });
  } catch (error) {
    return next(error);
  }
}

function createSkill(req, res, next) {
  const validated = validateSkill(req.body);
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  try {
    const result = db.prepare(`
      INSERT INTO skills (user_id, title, description, category, type)
      VALUES (?, ?, ?, ?, ?)
    `).run(req.session.user.id, ...validated.values);

    const skill = db.prepare(`
      SELECT skills.id, skills.user_id, skills.title, skills.description,
        skills.category, skills.type, skills.created_at, users.name AS owner_name
      FROM skills
      JOIN users ON users.id = skills.user_id
      WHERE skills.id = ?
    `).get(result.lastInsertRowid);

    skill.is_owner = true;
    return res.status(201).json({ message: 'Skill created.', skill });
  } catch (error) {
    return next(error);
  }
}

function updateSkill(req, res, next) {
  const id = getSkillId(req, res);
  if (id === null) {
    return;
  }

  const validated = validateSkill(req.body);
  if (validated.error) {
    return res.status(400).json({ error: validated.error });
  }

  try {
    const result = db.prepare(`
      UPDATE skills
      SET title = ?, description = ?, category = ?, type = ?
      WHERE id = ? AND user_id = ?
    `).run(...validated.values, id, req.session.user.id);

    if (result.changes === 0) {
      const existingSkill = db.prepare('SELECT id FROM skills WHERE id = ?').get(id);
      if (!existingSkill) {
        return res.status(404).json({ error: 'Skill not found.' });
      }

      return res.status(403).json({ error: 'You can only edit your own skills.' });
    }

    const skill = db.prepare(`
      SELECT skills.id, skills.user_id, skills.title, skills.description,
        skills.category, skills.type, skills.created_at, users.name AS owner_name
      FROM skills
      JOIN users ON users.id = skills.user_id
      WHERE skills.id = ?
    `).get(id);

    skill.is_owner = true;
    return res.json({ message: 'Skill updated.', skill });
  } catch (error) {
    return next(error);
  }
}

function deleteSkill(req, res, next) {
  const id = getSkillId(req, res);
  if (id === null) {
    return;
  }

  try {
    const result = db.prepare('DELETE FROM skills WHERE id = ? AND user_id = ?')
      .run(id, req.session.user.id);

    if (result.changes === 0) {
      const existingSkill = db.prepare('SELECT id FROM skills WHERE id = ?').get(id);
      if (!existingSkill) {
        return res.status(404).json({ error: 'Skill not found.' });
      }

      return res.status(403).json({ error: 'You can only delete your own skills.' });
    }

    return res.json({ message: 'Skill deleted.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listSkills, getSkill, createSkill, updateSkill, deleteSkill };
