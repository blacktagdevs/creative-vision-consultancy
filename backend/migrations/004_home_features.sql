-- Creative Vision Consultancy — the three service cards on the home page.
-- Each card shows one of her services; she picks which one, and nothing else.
-- The card's name, wording and photo come from that service, so they follow
-- her edits on the Services screen.
--
-- There are always three slots (the CHECK). A slot whose service is deleted
-- goes empty (ON DELETE SET NULL) and the card is hidden until she picks
-- another; a draft service's card is hidden the same way.
--
-- The slots start with the services the hand-written cards pointed at.
-- ON CONFLICT DO NOTHING keeps a re-run from undoing her choices.

CREATE TABLE IF NOT EXISTS home_features (
  slot        smallint PRIMARY KEY,
  service_id  uuid REFERENCES services(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT home_features_slot_chk CHECK (slot BETWEEN 1 AND 3)
);

INSERT INTO home_features (slot, service_id) VALUES
  (1, (SELECT id FROM services WHERE slug = 'full-planning')),
  (2, (SELECT id FROM services WHERE slug = 'full-vision-planning')),
  (3, (SELECT id FROM services WHERE slug = 'consulting'))
ON CONFLICT (slot) DO NOTHING;
