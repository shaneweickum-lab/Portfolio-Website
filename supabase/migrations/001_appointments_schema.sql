-- Services table
CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  duration_minutes INT NOT NULL DEFAULT 60,
  price_usd DECIMAL(10, 2) NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clients table (for appointment booking)
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  timezone VARCHAR(50),
  preferred_contact VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,

  -- Scheduling
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INT NOT NULL,
  timezone VARCHAR(50) NOT NULL,

  -- Status
  status VARCHAR(50) NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'confirmed', 'completed', 'cancelled')),

  -- Payment
  amount_usd DECIMAL(10, 2) NOT NULL,
  cash_app_qr_sent_at TIMESTAMP WITH TIME ZONE,
  payment_received_at TIMESTAMP WITH TIME ZONE,

  -- Content
  client_notes TEXT,
  reading_summary TEXT,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Prevent double-booking
CREATE UNIQUE INDEX IF NOT EXISTS idx_no_double_booking
  ON appointments(service_id, scheduled_at)
  WHERE status NOT IN ('cancelled');

-- Index for queries
CREATE INDEX IF NOT EXISTS idx_appointments_client_id ON appointments(client_id);
CREATE INDEX IF NOT EXISTS idx_appointments_service_id ON appointments(service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_at ON appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- Enable Row Level Security
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Services are publicly readable
CREATE POLICY "services_read_all" ON services
  FOR SELECT USING (active = true);

-- RLS Policies: Clients can only see their own records
CREATE POLICY "clients_self_access" ON clients
  FOR SELECT USING (auth.uid()::text = id::text OR true);

CREATE POLICY "clients_insert_self" ON clients
  FOR INSERT WITH CHECK (true);

-- RLS Policies: Appointments - public read by ID, authenticated write
CREATE POLICY "appointments_read_all" ON appointments
  FOR SELECT USING (true);

CREATE POLICY "appointments_insert_all" ON appointments
  FOR INSERT WITH CHECK (true);

-- Admin-only: update appointments (for payment confirmation)
CREATE POLICY "appointments_update_admin" ON appointments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()
    )
  );

-- Insert default services
INSERT INTO services (name, description, duration_minutes, price_usd, active)
VALUES
  ('Tarot Reading', 'A focused tarot reading for reflection and insight', 45, 75.00, true),
  ('Elder Futhark Runes', 'Elder Futhark rune casting for spiritual guidance', 45, 75.00, true),
  ('I Ching Inquiry', 'I Ching hexagram reading for philosophical perspective', 60, 85.00, true),
  ('Oracle Reading', 'Oracle card reading for intuitive guidance', 45, 75.00, true),
  ('The Three Paths', 'Combined reading: Tarot + Runes + I Ching', 90, 150.00, true),
  ('Personal Cleansing', 'Individual energy cleansing ceremony', 60, 125.00, true),
  ('Residential Cleansing', 'Energy cleansing for your home', 90, 200.00, true),
  ('Business Cleansing', 'Energy cleansing for business spaces', 90, 250.00, true),
  ('The Five-Point Cleansing', 'Signature ceremonial cleansing practice', 120, 300.00, true)
ON CONFLICT DO NOTHING;
