-- user_flows
CREATE TABLE user_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id UUID NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  steps JSONB NOT NULL,
  confidence TEXT NOT NULL, -- high | medium | low
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- task_flows
CREATE TABLE task_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id UUID NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  related_user_flow_step TEXT NOT NULL,
  steps JSONB NOT NULL,
  confidence TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ia_nodes
CREATE TABLE ia_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id UUID NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  type TEXT NOT NULL, -- page | feature
  metadata JSONB
);

-- ia_edges
CREATE TABLE ia_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id UUID NOT NULL REFERENCES simulations(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  target TEXT NOT NULL,
  label TEXT
);
