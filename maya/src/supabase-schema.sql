-- Create the pgvector extension if it doesn't exist
create extension if not exists vector;

-- Create the insights/memories table
create table if not exists avatar_insights (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  content text not null,
  category text not null,
  embedding vector(768), -- Gemini text-embedding-004 outputs 768 dimensions
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create a function to search for similar insights
create or replace function match_insights (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  p_user_id text
)
returns table (
  id uuid,
  content text,
  category text,
  similarity float
)
language sql stable
as $$
  select
    id,
    content,
    category,
    1 - (avatar_insights.embedding <=> query_embedding) as similarity
  from avatar_insights
  where user_id = p_user_id
    and 1 - (avatar_insights.embedding <=> query_embedding) > match_threshold
  order by similarity desc
  limit match_count;
$$;

-- Enable Row Level Security (RLS)
alter table avatar_insights enable row level security;

-- Policy: Users can only select their own insights
create policy "Users can view their own insights"
on avatar_insights for select
using (auth.uid()::text = user_id);

-- Policy: Users can only insert their own insights
create policy "Users can insert their own insights"
on avatar_insights for insert
with check (auth.uid()::text = user_id);

-- Policy: Users can only delete their own insights
create policy "Users can delete their own insights"
on avatar_insights for delete
using (auth.uid()::text = user_id);


-- Create the users table in the public schema if it doesn't exist
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  subscription_tier TEXT DEFAULT 'free',
  minutes_balance INTEGER DEFAULT 15,
  stripe_customer_id TEXT,
  revenuecat_app_user_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow users to view their own profile
CREATE POLICY "Users can view their own profile" 
ON public.users FOR SELECT 
USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile" 
ON public.users FOR UPDATE 
USING (auth.uid() = id);


-- Monetization updates for users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free',
ADD COLUMN IF NOT EXISTS minutes_balance INTEGER DEFAULT 15,
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS revenuecat_app_user_id TEXT;

-- Trigger to create user row on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, subscription_tier, minutes_balance)
  VALUES (new.id, new.email, 'free', 15);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- RPC for deleting own user
CREATE OR REPLACE FUNCTION delete_user()
RETURNS void AS $$
BEGIN
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
