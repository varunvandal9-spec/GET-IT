const db = require('../config/db');

function makeSlug(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

exports.listCategories = (req, res, next) => {
  try {
    const categories = db.prepare(`
      SELECT c.*, COUNT(CASE WHEN p.status = 'active' THEN 1 END) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `).all();
    return res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = (req, res, next) => {
  try {
    const { name, description = '', image = '', icon = 'Grid' } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }
    const slug = makeSlug(name);
    const exists = db.prepare('SELECT id FROM categories WHERE LOWER(name) = ? OR slug = ?').get(name.trim().toLowerCase(), slug);
    if (exists) {
      return res.status(409).json({ success: false, message: 'Category already exists.' });
    }

    const result = db.prepare(`
      INSERT INTO categories (name, slug, description, image, icon) VALUES (?, ?, ?, ?, ?)
    `).run(name.trim(), slug, description.trim(), image.trim(), icon.trim() || 'Grid');

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ success: true, message: 'Category created.', category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, image, icon } = req.body;
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const newName = name ? name.trim() : existing.name;
    const newSlug = name ? makeSlug(name) : existing.slug;
    db.prepare(`
      UPDATE categories SET name = ?, slug = ?, description = ?, image = ?, icon = ? WHERE id = ?
    `).run(
      newName,
      newSlug,
      description !== undefined ? description.trim() : existing.description,
      image !== undefined ? image.trim() : existing.image,
      icon !== undefined ? icon.trim() : existing.icon,
      id
    );

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return res.json({ success: true, message: 'Category updated.', category });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = (req, res, next) => {
  try {
    const { id } = req.params;
    const count = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?').get(id).cnt;
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category because ${count} product(s) are assigned to it. Move or delete those products first.`
      });
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    return res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
};
