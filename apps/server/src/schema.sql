CREATE TABLE IF NOT EXISTS shots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  filename text NOT NULL,
  storage_path text NOT NULL,
  mime text NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  phash char(16) NOT NULL,
  dup_count int NOT NULL DEFAULT 1,
  title text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  doc_type text NOT NULL DEFAULT '其他',
  content_time date,
  location text,
  entities jsonb NOT NULL DEFAULT '[]'::jsonb,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  ocr_text text NOT NULL DEFAULT '',
  embedding jsonb,
  raw_model_output jsonb,
  status text NOT NULL DEFAULT 'pending',
  error text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shots_session ON shots (session_id);
CREATE INDEX IF NOT EXISTS idx_shots_session_phash ON shots (session_id, phash);
CREATE INDEX IF NOT EXISTS idx_shots_status ON shots (status);
