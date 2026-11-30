-- Creative Vision Consultancy — the fixed page sections the owner can edit:
-- the "A Full-Service Studio" section on the home page and the two sections of
-- the About page. Their wording and photo are hers to change; how many there
-- are is not. The set of keys is fixed by the CHECK below and there is no
-- create or delete route, so every page always has exactly its sections.
--
-- image_url NULL means "the site's built-in photo for this section" (bundled
-- in public/images, or the portrait placeholder on About), so she can go back
-- to it by removing hers. Keep the keys in step with SECTION_KEYS in
-- src/lib/validation.js and app/lib/sections.ts.
--
-- The rows start with the copy the site launched with. ON CONFLICT DO NOTHING
-- keeps a re-run from overwriting anything she has since changed.

CREATE TABLE IF NOT EXISTS page_sections (
  key         text PRIMARY KEY,
  eyebrow     text,
  title       text NOT NULL,
  body        text NOT NULL,
  image_url   text,
  image_alt   text,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT page_sections_key_chk CHECK (key IN ('home_intro', 'about_story', 'about_owner'))
);

INSERT INTO page_sections (key, eyebrow, title, body) VALUES
  (
    'home_intro',
    'A Full-Service Studio',
    'Curated celebrations, thoughtfully planned.',
    'Creative Vision Consultancy is a full-service wedding and event management company serving weddings, social, and corporate events. From intimate gatherings to large-scale celebrations, we transform your vision into a seamless, thoughtfully curated experience that feels personal, intentional, and unforgettable.'
  ),
  (
    'about_story',
    'Creative Vision Consultancy',
    'Personal, intentional, unforgettable.',
    'Creative Vision Consultancy is a full-service wedding and event management company serving weddings, social, and corporate events. From intimate gatherings to large-scale celebrations, we transform your vision into a seamless, thoughtfully curated experience that feels personal, intentional, and unforgettable.

From planning to execution, our goal is for clients to fully enjoy their day, knowing every detail has been managed and every guest is considered. Based in Atlanta and serving clients nationwide, we approach every event with care, precision, and respect for the story being told.'
  ),
  (
    'about_owner',
    'Meet the Owner',
    'A dynamic experience curator.',
    'CVC is owned by a dynamic experience curator with a background in event production and business management. With over seven years of experience, she is passionate about creating meaningful, memorable moments that reflect each client’s vision. Known for her attention to detail and calm, organized approach, she ensures every event feels effortless, elevated, and truly personal.'
  )
ON CONFLICT (key) DO NOTHING;
