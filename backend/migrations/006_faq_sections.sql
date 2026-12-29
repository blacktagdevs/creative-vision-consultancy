-- Creative Vision Consultancy — the FAQ page in sections, after the layout the
-- client sent:
--   faqs.section   which of the page's four sections a question sits in
--   faq_*          six more page_sections: the page's opening (with a photo),
--                  the heading and line of text of each section, and the close
--
-- As with the other page sections she edits the wording but can't add or
-- remove one. Keep the keys in step with SECTION_KEYS and FAQ_SECTIONS in
-- src/lib/validation.js and app/lib/sections.ts.

ALTER TABLE faqs ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'general';
ALTER TABLE faqs DROP CONSTRAINT IF EXISTS faqs_section_chk;
ALTER TABLE faqs ADD CONSTRAINT faqs_section_chk
  CHECK (section IN ('general', 'planning', 'booking', 'experience'));

ALTER TABLE page_sections DROP CONSTRAINT IF EXISTS page_sections_key_chk;
ALTER TABLE page_sections ADD CONSTRAINT page_sections_key_chk
  CHECK (key IN ('home_intro', 'home_approach', 'about_story', 'about_owner', 'about_culture',
                 'faq_header', 'faq_general', 'faq_planning', 'faq_booking', 'faq_experience', 'faq_closing'));

INSERT INTO page_sections (key, eyebrow, title, body) VALUES
  ('faq_header', 'Frequently Asked Questions', 'A Little More Clarity.',
   'Find answers to commonly asked questions about our services, planning approach, and what to expect when working with CVC.'),
  ('faq_general', NULL, 'General Information', 'The basics about CVC, the types of events we plan, and where we serve.'),
  ('faq_planning', NULL, 'Planning & Services', 'Our planning options, what’s included, and how to determine the right fit for your event.'),
  ('faq_booking', NULL, 'Investment & Booking', 'Pricing, payment details, and how to secure your date.'),
  ('faq_experience', NULL, 'The CVC Experience', 'What it’s like to work with us from planning to event day.'),
  ('faq_closing', NULL, 'Still Have Questions?', 'We’d love to connect, learn more about your event, and explore how we can support you.')
ON CONFLICT (key) DO NOTHING;

-- The questions from her layout. `was` is the starting question (migration 005)
-- it replaces, if any: that row is reworded only if she hasn't touched it, and
-- keeps her words if she has. Answers use only what her site already says. The
-- one that would state a policy it doesn't (preferred vendors) starts hidden.
CREATE TEMP TABLE faq_plan (ord int, section text, status text, was text, was_answer text, question text, answer text) ON COMMIT DROP;
INSERT INTO faq_plan VALUES
  (0, 'general', 'published', 'What kinds of events do you plan?',
   'We plan weddings, social celebrations, and corporate events. Corporate work includes conferences, brand launches, VIP dinners, networking events, and team retreats.',
   'What types of events does CVC plan?',
   'We plan weddings, social celebrations, and corporate events. Corporate work includes conferences, brand launches, VIP dinners, networking events, and team retreats.'),
  (1, 'general', 'published', 'Where are you based, and do you travel?',
   'We are based in Atlanta and serve clients nationwide.',
   'Where are you based, and do you travel?',
   'We are based in Atlanta and serve clients nationwide.'),
  (2, 'general', 'published', NULL, NULL,
   'Do you plan multicultural and traditional celebrations?',
   'Yes. We are committed to honoring the cultural traditions that make your celebration your own. From Nigerian traditional weddings to Ethiopian receptions, and weddings that bring two families’ customs together, this is work we know and love.'),
  (3, 'planning', 'published', 'Which wedding service is right for me?',
   'Full Planning is for couples who want a dedicated planning partner from the first decision to the final celebration.

Partial Planning is for couples who have a foundation in place and need professional support with the remaining decisions.

Month-of Coordination is for couples who have done their own planning and are ready to hand over the final details.',
   'How do I know which planning service is right for me?',
   'It comes down to how much you’ve already planned and how much support you’d like. If you’re just getting started, Full Planning gives you a dedicated partner from the first decision. If some pieces are in place, Partial Planning helps with the rest. If your plans are made, Wedding Day Management takes over the final details.

If you only need direction, a one-on-one consulting session, virtual or in person, can help you find your next steps.'),
  (4, 'planning', 'published', NULL, NULL,
   'What’s the difference between Full Planning, Partial Planning, and Wedding Management?',
   'Full Planning covers the whole journey: your budget, venue and vendors, design, logistics, rehearsal, and wedding day.

Partial Planning builds on the work you’ve already done. We review your existing plans and budget, support the vendor and design decisions that are left, and manage your rehearsal and wedding day.

Wedding Day Management, also called Month-of Coordination, is for couples who have done their own planning. It begins approximately eight weeks before your wedding, when we organize the logistics, communicate with your vendors, and manage the execution of your celebration.'),
  (5, 'planning', 'published', 'I’ve already started planning. Can you still help?',
   'Yes. With Partial Planning we review your existing plans and budget, build on the work you’ve already done, and help with what’s left.',
   'Can I hire CVC if I’ve already booked my venue or vendors?',
   'Yes. With Partial Planning we review your existing plans and budget, build on the work you’ve already done, and help with what’s left. If everything is booked, Wedding Day Management brings it all together.'),
  (6, 'booking', 'published', 'How much do your services cost?',
   'Starting prices are listed with each service on our Services page. They reflect the starting investment, and the final scope is tailored to each celebration. Corporate events are priced to fit the event.',
   'What is the investment to work with CVC?',
   'Starting prices are listed with each service on our Services page. They reflect the starting investment, and the final scope is tailored to each celebration. Corporate events are priced to fit the event.'),
  (7, 'booking', 'published', NULL, NULL,
   'How far in advance should I book?',
   'As early as you can. We intentionally take on a limited number of events to ensure exceptional service, so reaching out early gives you the best chance that your date is available.'),
  (8, 'booking', 'published', 'How do I get started?',
   'Send us an inquiry with a few details about your event. We intentionally take on a limited number of events to ensure exceptional service, so submitting an inquiry does not guarantee availability.',
   'How do I officially book CVC?',
   'Start by sending us an inquiry with a few details about your event. From there, we’ll talk through availability and the next steps with you.

We intentionally take on a limited number of events to ensure exceptional service, so submitting an inquiry does not guarantee availability.'),
  (9, 'experience', 'published', NULL, NULL,
   'Will you help me stay within my event budget?',
   'Yes. Budget planning and management is part of both Full Planning and Social Event Planning, and Partial Planning includes a review of your existing budget. Consulting sessions can also help you decide what to prioritize.'),
  (10, 'experience', 'draft', NULL, NULL,
   'Am I required to use your preferred vendors?',
   'No. We’re happy to recommend vendors and help you choose, but the final decision is yours. If you already have vendors in mind, tell us about them in your inquiry.'),
  (11, 'experience', 'published', NULL, NULL,
   'How involved will I be in the planning process?',
   'It depends on the service you choose. With Full Planning, we take the lead and guide you through the decisions. With Partial Planning, we build on what you’ve done and provide direction where it’s needed. With Wedding Day Management, the planning is yours, and we take over the final details and the day itself.');

-- Anything not in the plan goes after it, in its present order.
UPDATE faqs SET sort_order = sort_order + 100;

UPDATE faqs f SET section = p.section, sort_order = p.ord, updated_at = now(),
  question = CASE WHEN f.answer = p.was_answer THEN p.question ELSE f.question END,
  answer   = CASE WHEN f.answer = p.was_answer THEN p.answer   ELSE f.answer   END
FROM faq_plan p WHERE f.question = p.was;

INSERT INTO faqs (section, sort_order, status, question, answer)
SELECT p.section, p.ord, p.status, p.question, p.answer
FROM faq_plan p WHERE p.was IS NULL AND NOT EXISTS (SELECT 1 FROM faqs f WHERE f.question = p.question);

-- Two starting questions aren't in her layout, and the answers above now cover
-- them. Hidden, not deleted, and only if she hasn't reworded them.
UPDATE faqs SET status = 'draft', section = 'planning', updated_at = now()
WHERE (question = 'When does month-of coordination begin?'
       AND answer = 'Approximately eight weeks before your wedding. We organize the logistics, communicate with your vendors, and manage the execution of your celebration.')
   OR (question = 'Can I book a single consultation?'
       AND answer = 'Yes. Consulting sessions are one-on-one, available virtually or in person, and tailored to what you need, whether that’s a clear vision, a budget, or next steps.');
