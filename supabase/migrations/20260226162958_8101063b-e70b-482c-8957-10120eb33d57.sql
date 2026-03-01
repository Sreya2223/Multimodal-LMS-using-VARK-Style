
-- Create enum for app roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create modules table for structured content
CREATE TABLE public.modules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    description text,
    objectives text[] DEFAULT '{}',
    order_index integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Modules viewable by authenticated users"
ON public.modules FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage modules"
ON public.modules FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add module_id to content table
ALTER TABLE public.content ADD COLUMN module_id uuid REFERENCES public.modules(id) ON DELETE SET NULL;

-- Create module_progress table
CREATE TABLE public.module_progress (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    module_id uuid REFERENCES public.modules(id) ON DELETE CASCADE NOT NULL,
    completed boolean NOT NULL DEFAULT false,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, module_id)
);

ALTER TABLE public.module_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own module progress"
ON public.module_progress FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own module progress"
ON public.module_progress FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own module progress"
ON public.module_progress FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- Allow admins to manage content
CREATE POLICY "Admins can manage content"
ON public.content FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to manage quiz questions
CREATE POLICY "Admins can manage quiz questions"
ON public.quiz_questions FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to view all quiz scores
CREATE POLICY "Admins can view all quiz scores"
ON public.quiz_scores FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
