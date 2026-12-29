-- Creative Vision Consultancy — additions from the December 2026 review:
--   home_approach   a section on the home page, after the service cards: a
--                   heading, a line of text and three points (items)
--   about_culture   a third section on the About page, with two photos
--   faqs            the questions on /faq; hers to add, edit, order and hide
--
-- Like the first three sections, the two new ones are fixed slots: she edits
-- them but can't add or remove one. items holds [{title, text}, ...] and is
-- only used by home_approach; image2_* only by about_culture. Keep the keys in
-- step with SECTION_KEYS in src/lib/validation.js and app/lib/sections.ts.

ALTER TABLE page_sections
  ADD COLUMN IF NOT EXISTS image2_url  text,
  ADD COLUMN IF NOT EXISTS image2_alt  text,
  ADD COLUMN IF NOT EXISTS items       jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE page_sections DROP CONSTRAINT IF EXISTS page_sections_key_chk;
ALTER TABLE page_sections ADD CONSTRAINT page_sections_key_chk
  CHECK (key IN ('home_intro', 'home_approach', 'about_story', 'about_owner', 'about_culture'));

INSERT INTO page_sections (key, eyebrow, title, body, items) VALUES
  (
    'home_approach',
    'The CVC Approach',
    'Thoughtful Planning. Genuine Care. Exceptional Execution.',
    'A personal approach to planning, backed by the experience to bring it all together.',
    '[
      {"title": "Planning With Purpose", "text": "A thoughtful plan built around your vision, priorities, and investment."},
      {"title": "People First, Always", "text": "Genuine care, attentive service, and a commitment to making you feel supported."},
      {"title": "Every Detail, Expertly Managed", "text": "Professional oversight of the logistics and moving pieces that make it all happen."}
    ]'::jsonb
  ),
  (
    'about_culture',
    NULL,
    'Rooted in Culture. Centered Around You.',
    'We are committed to honoring the cultural traditions that make your celebration your own. From Nigerian traditional weddings to Ethiopian receptions, and weddings that bring two families’ customs together, this is work we know and love.

We plan the day around the traditions that matter to your family, so each one has its moment and you are free to enjoy it.',
    '[]'::jsonb
  )
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS faqs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question     text NOT NULL,
  answer       text NOT NULL,                 -- plain text; blank line = new paragraph
  sort_order   integer NOT NULL DEFAULT 0,
  status       text NOT NULL DEFAULT 'draft',
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT faqs_status_chk CHECK (status IN ('draft', 'published'))
);

CREATE INDEX IF NOT EXISTS idx_faqs_status_order ON faqs (status, sort_order);

-- Starting questions, answered only with what her site already says. Prices are
-- left to the Services page, so changing one there can't contradict this.
INSERT INTO faqs (question, answer, sort_order, status)
SELECT q, a, ord, 'published'
FROM (VALUES
  (0, 'What kinds of events do you plan?',
      'We plan weddings, social celebrations, and corporate events. Corporate work includes conferences, brand launches, VIP dinners, networking events, and team retreats.'),
  (1, 'Where are you based, and do you travel?',
      'We are based in Atlanta and serve clients nationwide.'),
  (2, 'Which wedding service is right for me?',
      'Full Planning is for couples who want a dedicated planning partner from the first decision to the final celebration.

Partial Planning is for couples who have a foundation in place and need professional support with the remaining decisions.

Month-of Coordination is for couples who have done their own planning and are ready to hand over the final details.'),
  (3, 'I’ve already started planning. Can you still help?',
      'Yes. With Partial Planning we review your existing plans and budget, build on the work you’ve already done, and help with what’s left.'),
  (4, 'When does month-of coordination begin?',
      'Approximately eight weeks before your wedding. We organize the logistics, communicate with your vendors, and manage the execution of your celebration.'),
  (5, 'How much do your services cost?',
      'Starting prices are listed with each service on our Services page. They reflect the starting investment, and the final scope is tailored to each celebration. Corporate events are priced to fit the event.'),
  (6, 'Can I book a single consultation?',
      'Yes. Consulting sessions are one-on-one, available virtually or in person, and tailored to what you need, whether that’s a clear vision, a budget, or next steps.'),
  (7, 'How do I get started?',
      'Send us an inquiry with a few details about your event. We intentionally take on a limited number of events to ensure exceptional service, so submitting an inquiry does not guarantee availability.')
) AS start(ord, q, a)
WHERE NOT EXISTS (SELECT 1 FROM faqs);
