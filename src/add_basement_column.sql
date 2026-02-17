-- Add has_basement column to spots table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'spots' 
    AND column_name = 'has_basement'
  ) THEN
    ALTER TABLE public.spots ADD COLUMN has_basement BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Update specific buildings to have a basement
-- UPDATE spots SET has_basement = TRUE WHERE name ILIKE '%Library%' OR name ILIKE '%Homer Babbidge%';
-- UPDATE spots SET has_basement = TRUE WHERE name ILIKE '%ITE%' OR name ILIKE '%Information%';

-- For safety, run Select first to confirm IDs, but here we'll just apply based on names
UPDATE public.spots 
SET has_basement = TRUE 
WHERE name ILIKE '%Homer Babbidge%' 
   OR name ILIKE '%Information Technologies%';
