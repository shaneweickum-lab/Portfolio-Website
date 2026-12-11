-- Tarot Cards table
CREATE TABLE tarot_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  arcana VARCHAR(10) NOT NULL, -- 'major' or 'minor'
  suit VARCHAR(20), -- 'wands', 'cups', 'swords', 'pentacles', null for major
  number INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  keywords TEXT[], -- array of keywords
  meaning_upright TEXT NOT NULL,
  meaning_reversed TEXT,
  description TEXT,
  imagery_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Runes table
CREATE TABLE runes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  letter VARCHAR(5) NOT NULL,
  transliteration VARCHAR(50),
  meaning VARCHAR(255) NOT NULL,
  description TEXT,
  keywords TEXT[],
  sound VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- I Ching Hexagrams table
CREATE TABLE iching_hexagrams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number INT NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  trigram_above VARCHAR(50),
  trigram_below VARCHAR(50),
  meaning VARCHAR(255),
  description TEXT,
  keywords TEXT[],
  judgement TEXT,
  image_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grimoire Entries (published content)
CREATE TABLE grimoire_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  content TEXT NOT NULL,
  excerpt TEXT,
  category VARCHAR(50), -- 'wisdom', 'practice', 'history', 'interpretation'
  tags TEXT[],
  featured BOOLEAN DEFAULT false,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_tarot_arcana ON tarot_cards(arcana);
CREATE INDEX idx_tarot_suit ON tarot_cards(suit);
CREATE INDEX idx_runes_letter ON runes(letter);
CREATE INDEX idx_iching_number ON iching_hexagrams(number);
CREATE INDEX idx_grimoire_category ON grimoire_entries(category);
CREATE INDEX idx_grimoire_published ON grimoire_entries(published_at DESC);
CREATE INDEX idx_grimoire_slug ON grimoire_entries(slug);

-- RLS
ALTER TABLE tarot_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE runes ENABLE ROW LEVEL SECURITY;
ALTER TABLE iching_hexagrams ENABLE ROW LEVEL SECURITY;
ALTER TABLE grimoire_entries ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "tarot_read_all" ON tarot_cards FOR SELECT USING (true);
CREATE POLICY "runes_read_all" ON runes FOR SELECT USING (true);
CREATE POLICY "iching_read_all" ON iching_hexagrams FOR SELECT USING (true);
CREATE POLICY "grimoire_read_published" ON grimoire_entries FOR SELECT USING (published_at IS NOT NULL);

-- Admin write access (placeholder - full auth in app layer)
CREATE POLICY "tarot_write_admin" ON tarot_cards FOR INSERT WITH CHECK (true);
CREATE POLICY "runes_write_admin" ON runes FOR INSERT WITH CHECK (true);
CREATE POLICY "iching_write_admin" ON iching_hexagrams FOR INSERT WITH CHECK (true);
CREATE POLICY "grimoire_write_admin" ON grimoire_entries FOR INSERT WITH CHECK (true);
