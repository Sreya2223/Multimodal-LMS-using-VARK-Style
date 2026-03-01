
-- Module completion test questions (separate from existing quiz_questions)
CREATE TABLE public.module_tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.module_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Module tests viewable by authenticated users"
  ON public.module_tests FOR SELECT USING (true);

CREATE POLICY "Admins can manage module tests"
  ON public.module_tests FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- User test results
CREATE TABLE public.user_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own test results"
  ON public.user_test_results FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own test results"
  ON public.user_test_results FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Module recommendations mapping
CREATE TABLE public.module_recommendations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  recommended_module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  priority INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(source_module_id, recommended_module_id)
);

ALTER TABLE public.module_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Recommendations viewable by authenticated users"
  ON public.module_recommendations FOR SELECT USING (true);

CREATE POLICY "Admins can manage recommendations"
  ON public.module_recommendations FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Indexes
CREATE INDEX idx_module_tests_module_id ON public.module_tests(module_id);
CREATE INDEX idx_user_test_results_user_module ON public.user_test_results(user_id, module_id);
CREATE INDEX idx_module_recommendations_source ON public.module_recommendations(source_module_id, priority);
