-- Creative Vision Consultancy — the About, Services, Gallery and Inquire pages
-- open the way the FAQ page does: small label, heading and text on the left, a
-- photo on the right. Each opening becomes a page section she can edit; the
-- words are the ones those pages already had.
--
-- Keep the keys in step with SECTION_KEYS in src/lib/validation.js and
-- app/lib/sections.ts.

ALTER TABLE page_sections DROP CONSTRAINT IF EXISTS page_sections_key_chk;
ALTER TABLE page_sections ADD CONSTRAINT page_sections_key_chk
  CHECK (key IN ('home_intro', 'home_approach',
                 'about_header', 'about_story', 'about_owner', 'about_culture',
                 'services_header', 'gallery_header',
                 'faq_header', 'faq_general', 'faq_planning', 'faq_booking', 'faq_experience', 'faq_closing',
                 'inquire_header'));

INSERT INTO page_sections (key, eyebrow, title, body) VALUES
  ('about_header', 'Our Story', 'About', 'Care, precision, and respect for the story being told.'),
  ('services_header', 'Our Practice', 'Services',
   'Thoughtfully structured packages for weddings, social, and corporate events. Pricing reflects starting investment — final scope is tailored to each celebration.'),
  ('gallery_header', 'Portfolio', 'Gallery',
   'Explore a curated selection of weddings, celebrations, and social events that reflect our signature approach. Each event is designed to feel effortless for our clients and seamless for their guests.'),
  ('inquire_header', 'Inquire', 'Let’s Begin', 'We look forward to creating something unforgettable with you.')
ON CONFLICT (key) DO NOTHING;
