-- Accounting. Session payments and paid courses are already recorded (appointments.payment_received_at,
-- enrollments.paid_at); this table holds everything else: expenses, other income, and refunds.
-- Private: RLS on, no policies, no anon/authenticated grants (service-role key only).
CREATE TABLE IF NOT EXISTS public.accounting_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('income', 'expense', 'refund')),
  entry_date DATE NOT NULL,
  amount_usd NUMERIC(10,2) NOT NULL CHECK (amount_usd > 0 AND amount_usd <= 1000000),
  category TEXT NOT NULL CHECK (char_length(category) BETWEEN 1 AND 60),
  party TEXT CHECK (char_length(party) <= 200),
  description TEXT CHECK (char_length(description) <= 1000),
  payment_method TEXT CHECK (char_length(payment_method) <= 40),
  created_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS accounting_entries_date_idx ON public.accounting_entries (entry_date DESC);

-- A single settings row (the "id" column can only ever be true).
CREATE TABLE IF NOT EXISTS public.accounting_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  tax_set_aside_percent NUMERIC(4,1) NOT NULL DEFAULT 25 CHECK (tax_set_aside_percent BETWEEN 0 AND 60),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO public.accounting_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.accounting_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounting_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.accounting_entries FROM anon, authenticated;
REVOKE ALL ON public.accounting_settings FROM anon, authenticated;
