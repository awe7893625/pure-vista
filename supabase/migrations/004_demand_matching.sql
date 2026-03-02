-- Demand Matching (需求媒合) feature
-- Adds service_requests + service_request_bids tables
-- Also makes bookings.service_id nullable to support matched bookings

-- 1. Make service_id nullable in bookings (matched bookings have no service listing)
ALTER TABLE bookings ALTER COLUMN service_id DROP NOT NULL;

-- 2. Service Requests (posted by customers)
CREATE TYPE service_request_status AS ENUM ('open', 'matched', 'cancelled', 'expired');

CREATE TABLE service_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id),
  title TEXT NOT NULL,
  description TEXT,
  -- Schedule preference
  preferred_date DATE,
  preferred_start_time TIME,
  hours_needed NUMERIC(4,1) NOT NULL DEFAULT 2,
  -- Location
  location TEXT NOT NULL,
  district TEXT,
  area_sqm INTEGER,
  -- Budget
  budget_max INTEGER,                              -- TWD, optional upper limit
  -- Matching
  status service_request_status NOT NULL DEFAULT 'open',
  matched_cleaner_id UUID REFERENCES cleaners(id),
  matched_at TIMESTAMPTZ,
  -- Timestamps
  expires_at TIMESTAMPTZ,                          -- auto-expire if set
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bids on service requests (submitted by cleaners)
CREATE TYPE bid_status AS ENUM ('pending', 'accepted', 'rejected', 'withdrawn');

CREATE TABLE service_request_bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  cleaner_id UUID NOT NULL REFERENCES cleaners(id) ON DELETE CASCADE,
  proposed_price INTEGER NOT NULL,                 -- TWD
  proposed_hours NUMERIC(4,1),                     -- if different from request
  message TEXT,
  status bid_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(request_id, cleaner_id)                   -- one bid per cleaner per request
);

-- 4. Indexes
CREATE INDEX idx_service_requests_customer ON service_requests(customer_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_district ON service_requests(district);
CREATE INDEX idx_service_request_bids_request ON service_request_bids(request_id);
CREATE INDEX idx_service_request_bids_cleaner ON service_request_bids(cleaner_id);

-- 5. updated_at triggers
CREATE TRIGGER update_service_requests_updated_at
  BEFORE UPDATE ON service_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_request_bids_updated_at
  BEFORE UPDATE ON service_request_bids
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. RLS for new tables
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_request_bids ENABLE ROW LEVEL SECURITY;

-- service_requests: customer manages own; cleaners and public see open requests
CREATE POLICY "service_requests_select_open"
  ON service_requests FOR SELECT
  USING (status = 'open' OR customer_id = auth.uid() OR auth_user_role() = 'admin');

CREATE POLICY "service_requests_insert_customer"
  ON service_requests FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "service_requests_update_customer"
  ON service_requests FOR UPDATE
  USING (customer_id = auth.uid() OR auth_user_role() = 'admin');

-- service_request_bids: cleaner manages own bids; customer sees bids on their requests; admin sees all
CREATE POLICY "service_request_bids_select"
  ON service_request_bids FOR SELECT
  USING (
    cleaner_id = auth_cleaner_id()
    OR EXISTS (
      SELECT 1 FROM service_requests
      WHERE id = request_id AND customer_id = auth.uid()
    )
    OR auth_user_role() = 'admin'
  );

CREATE POLICY "service_request_bids_insert_cleaner"
  ON service_request_bids FOR INSERT
  WITH CHECK (cleaner_id = auth_cleaner_id());

CREATE POLICY "service_request_bids_update"
  ON service_request_bids FOR UPDATE
  USING (
    cleaner_id = auth_cleaner_id()
    OR EXISTS (
      SELECT 1 FROM service_requests
      WHERE id = request_id AND customer_id = auth.uid()
    )
    OR auth_user_role() = 'admin'
  );
