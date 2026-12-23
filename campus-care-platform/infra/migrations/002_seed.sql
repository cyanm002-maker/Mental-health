-- CampusCare Seed Data (Rooms & Tele-MANAS Helpline)

INSERT INTO rooms (slug, title, description)
VALUES
  ('library', 'Library Quiet Check-In', 'Anonymous space for study fatigue, focus blocks, and late-night exam stress.'),
  ('canteen', 'Canteen Breather', 'Casual peer check-in for social overwhelm, loneliness, or taking a real break.'),
  ('exams', 'Exam Pressure Room', 'Talk through test anxiety, backlogs, and post-exam decompression without judgment.'),
  ('placements', 'Placements & Rejections', 'Peer support for interview burnout, comparison fatigue, and rejection recovery.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO crisis_resources (name, phone, hours, scope, description, priority)
SELECT
  'Tele-MANAS (National Tele-Mental Health Programme)',
  '14416',
  '24/7 (Free & Multilingual)',
  'national',
  'Government of India 24/7 mental health helpline (alternate toll-free: 1800-891-4416).',
  1
WHERE NOT EXISTS (
  SELECT 1 FROM crisis_resources WHERE phone = '14416'
);

INSERT INTO crisis_resources (name, phone, hours, scope, description, priority)
SELECT
  'Campus Counselling & Wellness Centre',
  'EXT-2200',
  'Mon–Sat, 9:00 AM – 6:00 PM',
  'campus',
  'On-campus confidential student counsellors and walk-in support desk.',
  10
WHERE NOT EXISTS (
  SELECT 1 FROM crisis_resources WHERE phone = 'EXT-2200'
);
