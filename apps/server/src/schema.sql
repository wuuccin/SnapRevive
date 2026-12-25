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
-- 用户手动加入的待办：null / open / done
ALTER TABLE shots ADD COLUMN IF NOT EXISTS todo_status text;
CREATE INDEX IF NOT EXISTS idx_shots_todo ON shots (session_id, todo_status);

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

-- 行程的用户覆盖：改名 / 移出误分组的截图（行程本身由时间地点派生）
CREATE TABLE IF NOT EXISTS trip_overrides (
  session_id text NOT NULL,
  trip_key text NOT NULL,
  name text,
  excluded_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, trip_key)
);

-- 用户自定义标签库：允许新建尚无截图使用的标签，改名/删除时同步到 shots.tags
CREATE TABLE IF NOT EXISTS tags (
  session_id text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, name)
);
CREATE INDEX IF NOT EXISTS idx_tags_session ON tags (session_id);
