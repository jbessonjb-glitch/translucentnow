-- Create the logical schemas
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS users;
CREATE SCHEMA IF NOT EXISTS freelancers;
CREATE SCHEMA IF NOT EXISTS journalists;
CREATE SCHEMA IF NOT EXISTS content;
CREATE SCHEMA IF NOT EXISTS admin;

-- 1. AUTH SCHEMA
CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. USERS SCHEMA
CREATE TABLE IF NOT EXISTS users.profiles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name VARCHAR(100),
    bio TEXT,
    settings JSONB DEFAULT '{}'
);

-- 3. FREELANCERS SCHEMA
CREATE TABLE IF NOT EXISTS freelancers.gigs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. JOURNALISTS SCHEMA
CREATE TABLE IF NOT EXISTS journalists.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    headline VARCHAR(255) NOT NULL,
    content TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    bias_report JSONB,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. CONTENT SCHEMA
CREATE TABLE IF NOT EXISTS content.media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    mime_type VARCHAR(100),
    file_name VARCHAR(255),
    file_size INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ADMIN SCHEMA
CREATE TABLE IF NOT EXISTS admin.bias_word_lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(100) NOT NULL,
    word_pattern TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium',
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin.flagged_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID REFERENCES journalists.articles(id),
    submitted_by UUID REFERENCES auth.users(id),
    bias_report JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    reviewed_by UUID REFERENCES auth.users(id),
    review_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS admin.appeals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flagged_content_id UUID REFERENCES admin.flagged_content(id),
    appellant_id UUID REFERENCES auth.users(id),
    reason TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    resolved_by UUID REFERENCES auth.users(id),
    resolution TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- Seed a system user for RSS imports (password: system123)
INSERT INTO auth.users (id, email, password_hash, role) VALUES
    ('00000000-0000-0000-0000-000000000001', 'system@newsplatform.com',
     '$2b$12$LJ3m4ys3Lk0TSwHiPbUJQ.4gE8A9gOs1MVMUH7RqGvPj7q3sMjOy6', 'admin')
ON CONFLICT (email) DO NOTHING;