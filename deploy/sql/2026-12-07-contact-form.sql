BEGIN;

CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id serial PRIMARY KEY,
  name varchar NOT NULL,
  email varchar NOT NULL,
  message varchar NOT NULL,
  source varchar NOT NULL,
  handled boolean DEFAULT false,
  updated_at timestamptz(3) NOT NULL DEFAULT now(),
  created_at timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS contact_submissions_updated_at_idx ON public.contact_submissions (updated_at);
CREATE INDEX IF NOT EXISTS contact_submissions_created_at_idx ON public.contact_submissions (created_at);

ALTER TABLE public.payload_locked_documents_rels
  ADD COLUMN IF NOT EXISTS contact_submissions_id integer;
DO $$
BEGIN
  ALTER TABLE public.payload_locked_documents_rels
    ADD CONSTRAINT payload_locked_documents_rels_contact_submissions_fk
    FOREIGN KEY (contact_submissions_id) REFERENCES public.contact_submissions(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$$;
CREATE INDEX IF NOT EXISTS payload_locked_documents_rels_contact_submissions_id_idx
  ON public.payload_locked_documents_rels (contact_submissions_id);

DO $$
DECLARE
  parent_table text;
  block_table text;
BEGIN
  FOREACH parent_table IN ARRAY ARRAY['pages', 'services', 'home_template'] LOOP
    block_table := parent_table || '_blocks_contact_form';
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS public.%I (
        _order integer NOT NULL,
        _parent_id integer NOT NULL,
        _path text NOT NULL,
        _locale public._locales NOT NULL,
        id varchar PRIMARY KEY,
        heading varchar,
        block_name varchar,
        CONSTRAINT %I FOREIGN KEY (_parent_id) REFERENCES public.%I(id) ON DELETE CASCADE
      )',
      block_table, block_table || '_parent_id_fk', parent_table
    );
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS subtitle varchar', block_table);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (_order)', block_table || '_order_idx', block_table);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (_parent_id)', block_table || '_parent_id_idx', block_table);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (_path)', block_table || '_path_idx', block_table);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (_locale)', block_table || '_locale_idx', block_table);
  END LOOP;
END;
$$;

COMMIT;
