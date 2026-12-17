-- Fresh installations only. Fail atomically on any existing application table.
BEGIN;
CREATE TABLE health_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL CHECK (btrim(user_id) <> ''),
  start_date date NOT NULL,
  end_date date CHECK (end_date >= start_date),
  flow text CHECK (flow IN ('light','medium','heavy')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cycles_by_owner ON health_cycles (user_id, start_date DESC);

CREATE TABLE health_symptoms (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text NOT NULL CHECK (btrim(user_id) <> ''),
  symptom_code text NOT NULL CHECK (symptom_code IN
    ('cramps','headache','bloating','fatigue','mood_low','mood_good',
     'tender_breasts','sleep_disruption','libido_change')),
  severity integer NOT NULL CHECK (severity BETWEEN 1 AND 10),
  recorded_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX symptoms_by_owner ON health_symptoms (user_id, recorded_on DESC, created_at DESC);

CREATE TABLE health_consents (
  user_id text NOT NULL CHECK (btrim(user_id) <> ''),
  purpose text NOT NULL CHECK (purpose IN ('ml_analysis','wearable_sync')),
  granted boolean NOT NULL,
  policy_version text NOT NULL CHECK (length(btrim(policy_version)) BETWEEN 1 AND 64),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, purpose)
);

CREATE TABLE kaggle_analysis_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL CHECK (btrim(user_id) <> ''),
  dataset_name text NOT NULL CHECK (length(btrim(dataset_name)) BETWEEN 1 AND 120),
  row_count integer NOT NULL CHECK (row_count BETWEEN 1 AND 5000),
  summary jsonb NOT NULL CHECK (jsonb_typeof(summary) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX runs_by_owner ON kaggle_analysis_runs (user_id, created_at DESC);
COMMIT;
