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

-- 收藏 / 收藏夹（幂等迁移）
ALTER TABLE shots ADD COLUMN IF NOT EXISTS is_favorited boolean NOT NULL DEFAULT false;
ALTER TABLE shots ADD COLUMN IF NOT EXISTS folder_id uuid;

CREATE TABLE IF NOT EXISTS folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_folders_session ON folders (session_id);
CREATE INDEX IF NOT EXISTS idx_shots_folder ON shots (folder_id);

-- 外键：删收藏夹时其内截图 folder_id 置空（不删截图）
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_shots_folder') THEN
    ALTER TABLE shots ADD CONSTRAINT fk_shots_folder
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL;
  END IF;
END $$;
