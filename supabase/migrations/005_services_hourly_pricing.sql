-- Add hourly pricing support to services table
ALTER TABLE services
  ADD COLUMN IF NOT EXISTS pricing_type TEXT DEFAULT 'session'
    CHECK (pricing_type IN ('session', 'hourly')),
  ADD COLUMN IF NOT EXISTS price_per_hour INTEGER;

COMMENT ON COLUMN services.pricing_type IS 'session = fixed price per session, hourly = NT$ per hour';
COMMENT ON COLUMN services.price_per_hour IS 'Price in TWD per hour (only used when pricing_type = hourly)';
