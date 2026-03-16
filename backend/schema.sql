CREATE TABLE IF NOT EXISTS business_ideas (
  id SERIAL PRIMARY KEY,
  message_id INTEGER UNIQUE,
  text TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  author VARCHAR(255),
  date_added TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  media_path TEXT,
  bm_id INTEGER REFERENCES current_bms(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS current_bms (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'Idea',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE current_bms ADD COLUMN IF NOT EXISTS order_index INTEGER;
ALTER TABLE current_bms ADD COLUMN IF NOT EXISTS comparison_metrics JSONB DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS bm_analysis (
    id SERIAL PRIMARY KEY,
    bm_id INTEGER REFERENCES current_bms(id) ON DELETE CASCADE,
    cogs NUMERIC,
    gross_profit NUMERIC,
    distribution TEXT,
    channels_of_distribution TEXT,
    cac NUMERIC,
    ltv_1_month NUMERIC,
    ltv_3_months NUMERIC,
    ltv_6_months NUMERIC,
    ltv_1_year NUMERIC,
    ltv_2_years NUMERIC,
    ltv_3_years NUMERIC,
    revenue_churn_per_year NUMERIC,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(bm_id)
);

CREATE TABLE IF NOT EXISTS bm_key_questions (
    id SERIAL PRIMARY KEY,
    bm_id INTEGER REFERENCES current_bms(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT,
    is_expanded BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bm_action_items (
    id SERIAL PRIMARY KEY,
    bm_id INTEGER REFERENCES current_bms(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES bm_key_questions(id) ON DELETE SET NULL,
    task TEXT NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS search_parameters (
    id SERIAL PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    order_index FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
