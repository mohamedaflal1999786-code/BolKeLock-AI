CREATE TABLE IF NOT EXISTS agreements (id text PRIMARY KEY CHECK (id ~ '^[a-f0-9]{24}$'), document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'), revision bigint NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON TABLE agreements FROM PUBLIC;
