import { Router } from 'express';
import { pool } from '../../db/pool.js';

export const directoryRouter = Router();

directoryRouter.get('/qr/:slug', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, slug, title, description, is_active AS "isActive"
       FROM rooms
       WHERE slug = $1 AND is_active = TRUE`,
      [req.params.slug],
    );

    const room = result.rows[0];
    if (!room) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'QR room not found.' });
      return;
    }

    res.json({ room });
  } catch (err) {
    next(err);
  }
});
