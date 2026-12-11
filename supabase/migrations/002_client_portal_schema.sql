-- Client authentication and portal schema

-- Auth users table (for client login)
CREATE TABLE auth_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Journal settings (retention preferences)
CREATE TABLE journal_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
  retention_days INT DEFAULT 365, -- NULL = forever, 30/90/365/etc
  is_encrypted BOOLEAN DEFAULT false,
  password_protected BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Journal entries
CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title VARCHAR(255),
  content TEXT NOT NULL,
  mood VARCHAR(50), -- optional mood tag
  tags TEXT[], -- array of tags for organization
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  is_archived BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast journal retrieval
CREATE INDEX idx_journal_entries_client_id ON journal_entries(client_id);
CREATE INDEX idx_journal_entries_created_at ON journal_entries(created_at DESC);
CREATE INDEX idx_journal_entries_appointment_id ON journal_entries(appointment_id);

-- RLS policies for auth_users (read-only by own user)
ALTER TABLE auth_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own auth record"
  ON auth_users
  FOR SELECT
  USING (client_id = current_user_id());

-- RLS policies for journal_settings
ALTER TABLE journal_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own journal settings"
  ON journal_settings
  FOR SELECT
  USING (client_id = current_user_id());

CREATE POLICY "Users can update their own journal settings"
  ON journal_settings
  FOR UPDATE
  USING (client_id = current_user_id());

CREATE POLICY "Users can insert their own journal settings"
  ON journal_settings
  FOR INSERT
  WITH CHECK (client_id = current_user_id());

-- RLS policies for journal_entries
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own journal entries"
  ON journal_entries
  FOR SELECT
  USING (client_id = current_user_id());

CREATE POLICY "Users can insert their own journal entries"
  ON journal_entries
  FOR INSERT
  WITH CHECK (client_id = current_user_id());

CREATE POLICY "Users can update their own journal entries"
  ON journal_entries
  FOR UPDATE
  USING (client_id = current_user_id());

CREATE POLICY "Users can delete their own journal entries"
  ON journal_entries
  FOR DELETE
  USING (client_id = current_user_id());

-- Add reading_summary to appointments if not exists
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS reading_summary TEXT;
