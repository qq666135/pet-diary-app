-- ============================================================
-- 毛孩子成长记 - Supabase 数据库迁移脚本
-- 在 Supabase SQL Editor 中执行此文件
-- ============================================================

-- 1. 扩展用户表（profiles）
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 用户名查重索引
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

-- 2. 宠物档案
CREATE TABLE IF NOT EXISTS pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT DEFAULT '',
  birthday TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pets_user ON pets(user_id);

-- 3. 成长记录
CREATE TABLE IF NOT EXISTS entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'diary',
  date TEXT NOT NULL,
  content TEXT DEFAULT '',
  tags TEXT[] DEFAULT '{}',
  photos TEXT[] DEFAULT '{}',
  style_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_entries_pet ON entries(pet_id);

-- 4. 同步元数据
CREATE TABLE IF NOT EXISTS sync_meta (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  last_sync_at TIMESTAMPTZ DEFAULT now(),
  sync_version INTEGER DEFAULT 1
);

-- 5. updated_at 自动更新触发器
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- profiles
DROP TRIGGER IF EXISTS trg_profiles_updated ON profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- pets
DROP TRIGGER IF EXISTS trg_pets_updated ON pets;
CREATE TRIGGER trg_pets_updated
  BEFORE UPDATE ON pets
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- ============================================================
-- 6. RLS 策略
-- ============================================================

-- profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users manage own profile" ON profiles;
CREATE POLICY "users manage own profile" ON profiles
  FOR ALL USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 允许注册时创建 profile（auth.uid() 可能与 id 尚不匹配的场景）
DROP POLICY IF EXISTS "allow insert during signup" ON profiles;
CREATE POLICY "allow insert during signup" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- pets
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users manage own pets" ON pets;
CREATE POLICY "users manage own pets" ON pets
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- entries（通过 pet_id 追溯所有权）
ALTER TABLE entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users manage own entries" ON entries;
CREATE POLICY "users manage own entries" ON entries
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM pets WHERE pets.id = entries.pet_id)
  )
  WITH CHECK (
    auth.uid() = (SELECT user_id FROM pets WHERE pets.id = entries.pet_id)
  );

-- sync_meta
ALTER TABLE sync_meta ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "users manage own sync_meta" ON sync_meta;
CREATE POLICY "users manage own sync_meta" ON sync_meta
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 7. Storage Bucket（在 Supabase Dashboard → Storage 手动创建）
-- ============================================================
-- 创建 bucket：pet-photos（Public bucket，通过 RLS 控制访问）
-- 然后在 SQL Editor 中执行以下策略：

-- Storage RLS: 用户只能上传到自己的目录
-- (在 Dashboard → Storage → Policies 中配置，或执行以下 SQL)

-- 允许已认证用户读取 pet-photos
CREATE POLICY "authenticated users can read photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pet-photos' AND auth.role() = 'authenticated');

-- 允许用户上传到自己目录
CREATE POLICY "users can upload own photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pet-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 允许用户删除自己目录下的照片
CREATE POLICY "users can delete own photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'pet-photos'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- 8. 新用户注册时自动创建 profile（触发器）
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substring(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substring(NEW.id::text, 1, 8))
  );
  -- 初始化同步元数据
  INSERT INTO public.sync_meta (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 触发器：新用户注册时自动执行
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
