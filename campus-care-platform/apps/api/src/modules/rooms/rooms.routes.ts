import { Router } from 'express';
import { CreateRoomMessageSchema } from '@campuscare/shared-contracts';
import { pool } from '../../db/pool.js';
import { requireAnonToken } from '../../middleware/anon-token.js';
import {
  broadcastRoomMessage,
  subscribeToRoom,
} from '../../sockets/rooms.gateway.js';

export const roomsRouter = Router();

roomsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, slug, title, description, is_active AS "isActive"
       FROM rooms
       WHERE is_active = TRUE
       ORDER BY slug ASC`,
    );
    res.json({ rooms: result.rows });
  } catch (err) {
    next(err);
  }
});

roomsRouter.get('/:slug/messages', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT m.id, m.room_id AS "roomId", m.body, m.status, m.created_at AS "createdAt"
       FROM room_messages m
       JOIN rooms r ON r.id = m.room_id
       WHERE r.slug = $1 AND m.status = 'visible'
       ORDER BY m.created_at DESC
       LIMIT 50`,
      [req.params.slug],
    );
    res.json({ messages: result.rows.reverse() });
  } catch (err) {
    next(err);
  }
});

roomsRouter.post('/:slug/messages', requireAnonToken, async (req, res, next) => {
  try {
    const { body } = CreateRoomMessageSchema.parse(req.body);
    const roomResult = await pool.query<{ id: string }>(
      `SELECT id FROM rooms WHERE slug = $1 AND is_active = TRUE`,
      [req.params.slug],
    );

    const room = roomResult.rows[0];
    if (!room) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Room not found.' });
      return;
    }

    const insertResult = await pool.query<{
      id: string;
      roomId: string;
      body: string;
      status: 'visible' | 'hidden' | 'removed';
      createdAt: string;
    }>(
      `INSERT INTO room_messages (room_id, session_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, room_id AS "roomId", body, status, created_at AS "createdAt"`,
      [room.id, req.anonSession!.sid, body],
    );

    const slug = Array.isArray(req.params.slug)
      ? req.params.slug[0]
      : req.params.slug;
    const message = insertResult.rows[0]!;
    if (slug) {
      broadcastRoomMessage(slug, message);
    }

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

roomsRouter.get('/:slug/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const slug = Array.isArray(req.params.slug)
    ? req.params.slug[0]
    : req.params.slug;
  if (!slug) {
    res.status(400).end();
    return;
  }

  const unsubscribe = subscribeToRoom(slug, res);
  req.on('close', unsubscribe);
});
