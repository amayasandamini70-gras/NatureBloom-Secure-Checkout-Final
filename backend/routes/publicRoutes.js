const express = require('express');
const pool = require('../config/db');

const router = express.Router();

function makeAbsoluteUrl(req, url) {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  // /images files belong to the Vite frontend public folder, so keep them relative.
  if (String(url).startsWith('/images/')) return url;
  // /uploads files are served by the Node backend and need an API-origin URL.
  const base = `${req.protocol}://${req.get('host')}`;
  return `${base}${String(url).startsWith('/') ? '' : '/'}${url}`;
}

router.get('/categories', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
    const out = rows.map(r => ({ ...r, image_url: makeAbsoluteUrl(req, r.image_url) }));
    res.json(out);
  } catch (error) { next(error); }
});

router.get('/plants', async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const params = [];
    let sql = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
               FROM plants p LEFT JOIN categories c ON p.category_id = c.id
               WHERE p.status = 'active'`;
    if (category && category !== 'all') {
      sql += ' AND c.slug = ?';
      params.push(category);
    }
    if (search) {
      sql += ' AND (p.name LIKE ? OR p.scientific_name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY p.created_at DESC, p.id DESC';
    const [rows] = await pool.query(sql, params);
    // Ensure image URLs are absolute so frontend (served on a different origin) can load them
    const out = rows.map(r => ({
      ...r,
      image_url: makeAbsoluteUrl(req, r.image_url)
    }));
    res.json(out);
  } catch (error) { next(error); }
});

router.get('/plants/:slug', async (req, res, next) => {
  try {
    const [plants] = await pool.query(
      `SELECT p.*, c.name AS category_name FROM plants p
       LEFT JOIN categories c ON p.category_id = c.id WHERE p.slug = ?`,
      [req.params.slug]
    );
    if (!plants.length) return res.status(404).json({ message: 'Plant not found' });

    const plant = plants[0];
    const [images] = await pool.query('SELECT image_url FROM plant_images WHERE plant_id = ?', [plant.id]);
    const [guides] = await pool.query('SELECT * FROM care_guides WHERE plant_id = ?', [plant.id]);
    const mappedImages = images.map(i => ({ ...i, image_url: makeAbsoluteUrl(req, i.image_url) }));
    plant.image_url = makeAbsoluteUrl(req, plant.image_url);
    res.json({ ...plant, images: mappedImages, care_guide: guides[0] || null });
  } catch (error) { next(error); }
});

router.get('/packages', async (req, res, next) => {
  try {
    const [packages] = await pool.query('SELECT * FROM plant_packages WHERE status = ? ORDER BY created_at DESC', ['active']);
    for (const pack of packages) {
      const [items] = await pool.query(
        `SELECT pi.quantity, p.id, p.name, p.slug, p.image_url, p.price
         FROM package_items pi JOIN plants p ON pi.plant_id = p.id WHERE pi.package_id = ?`,
        [pack.id]
      );
      // map item image URLs
      pack.items = items.map(it => ({ ...it, image_url: makeAbsoluteUrl(req, it.image_url) }));
      pack.image_url = makeAbsoluteUrl(req, pack.image_url);
    }
    res.json(packages);
  } catch (error) { next(error); }
});

router.get('/packages/:id', async (req, res, next) => {
  try {
    const [packages] = await pool.query('SELECT * FROM plant_packages WHERE id = ?', [req.params.id]);
    if (!packages.length) return res.status(404).json({ message: 'Package not found' });
    const pack = packages[0];
    const [items] = await pool.query(
      `SELECT pi.quantity, p.id, p.name, p.slug, p.image_url, p.price, p.care_summary
       FROM package_items pi JOIN plants p ON pi.plant_id = p.id WHERE pi.package_id = ?`,
      [pack.id]
    );
    const mappedItems = items.map(it => ({ ...it, image_url: makeAbsoluteUrl(req, it.image_url) }));
    pack.image_url = makeAbsoluteUrl(req, pack.image_url);
    res.json({ ...pack, items: mappedItems });
  } catch (error) { next(error); }
});

router.get('/care-guides', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT cg.*, p.name AS plant_name, p.slug AS plant_slug, p.image_url
       FROM care_guides cg JOIN plants p ON cg.plant_id = p.id ORDER BY cg.created_at DESC`
    );
    const out = rows.map(r => ({ ...r, image_url: makeAbsoluteUrl(req, r.image_url) }));
    res.json(out);
  } catch (error) { next(error); }
});

router.get('/care-guides/:slug', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT cg.*, p.name AS plant_name, p.slug AS plant_slug, p.image_url
       FROM care_guides cg JOIN plants p ON cg.plant_id = p.id WHERE p.slug = ?`,
      [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ message: 'Care guide not found' });
    const row = rows[0];
    row.image_url = makeAbsoluteUrl(req, row.image_url);
    res.json(row);
  } catch (error) { next(error); }
});

router.get('/blog', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM blog_posts WHERE status = ? ORDER BY created_at DESC', ['published']);
    res.json(rows);
  } catch (error) { next(error); }
});

router.get('/blog/:slug', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM blog_posts WHERE slug = ?', [req.params.slug]);
    if (!rows.length) return res.status(404).json({ message: 'Blog post not found' });
    res.json(rows[0]);
  } catch (error) { next(error); }
});

module.exports = router;
