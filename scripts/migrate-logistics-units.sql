\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  invalid_transporters integer;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'transporters'
      AND column_name = 'capacity_weight'
  ) THEN
    ALTER TABLE transporters ADD COLUMN IF NOT EXISTS capacity_weight_grams integer;
    UPDATE transporters
    SET capacity_weight_grams = capacity_weight
    WHERE capacity_weight_grams IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'transporters'
      AND column_name = 'capacity_height'
  ) THEN
    ALTER TABLE transporters ADD COLUMN IF NOT EXISTS capacity_height_cm integer;

    SELECT COUNT(*)
    INTO invalid_transporters
    FROM transporters
    WHERE capacity_height IS NOT NULL
      AND (
        regexp_replace(lower(trim(capacity_height)), 'cm', '', 'g') !~ '^[0-9]+$'
        OR CAST(regexp_replace(lower(trim(capacity_height)), 'cm', '', 'g') AS integer) <= 0
      );

    IF invalid_transporters > 0 THEN
      RAISE EXCEPTION 'Invalid transporter capacity_height rows: %', invalid_transporters;
    END IF;

    UPDATE transporters
    SET capacity_height_cm = CAST(regexp_replace(lower(trim(capacity_height)), 'cm', '', 'g') AS integer)
    WHERE capacity_height_cm IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'transporters'
      AND column_name = 'capacity_width'
  ) THEN
    ALTER TABLE transporters ADD COLUMN IF NOT EXISTS capacity_width_cm integer;

    SELECT COUNT(*)
    INTO invalid_transporters
    FROM transporters
    WHERE capacity_width IS NOT NULL
      AND (
        regexp_replace(lower(trim(capacity_width)), 'cm', '', 'g') !~ '^[0-9]+$'
        OR CAST(regexp_replace(lower(trim(capacity_width)), 'cm', '', 'g') AS integer) <= 0
      );

    IF invalid_transporters > 0 THEN
      RAISE EXCEPTION 'Invalid transporter capacity_width rows: %', invalid_transporters;
    END IF;

    UPDATE transporters
    SET capacity_width_cm = CAST(regexp_replace(lower(trim(capacity_width)), 'cm', '', 'g') AS integer)
    WHERE capacity_width_cm IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'transporters'
      AND column_name = 'capacity_weight_grams'
  ) THEN
    IF EXISTS (
      SELECT 1
      FROM transporters
      WHERE capacity_weight_grams IS NULL
         OR capacity_height_cm IS NULL
         OR capacity_width_cm IS NULL
         OR capacity_weight_grams <= 0
         OR capacity_height_cm <= 0
         OR capacity_width_cm <= 0
    ) THEN
      RAISE EXCEPTION 'Transporter capacity migration produced invalid or null values.';
    END IF;

    ALTER TABLE transporters ALTER COLUMN capacity_weight_grams SET NOT NULL;
    ALTER TABLE transporters ALTER COLUMN capacity_height_cm SET NOT NULL;
    ALTER TABLE transporters ALTER COLUMN capacity_width_cm SET NOT NULL;
  END IF;
END $$;

ALTER TABLE agency_pricings ADD COLUMN IF NOT EXISTS price_per_gram_fcfa integer;
UPDATE agency_pricings
SET price_per_gram_fcfa = CASE
  WHEN price_per_gram_fcfa IS NOT NULL THEN price_per_gram_fcfa
  WHEN EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'agency_pricings'
      AND column_name = 'price_per_kg_fcfa'
  ) THEN GREATEST(1, ROUND(price_per_kg_fcfa::numeric / 1000.0)::integer)
  ELSE price_per_gram_fcfa
END;

ALTER TABLE agency_pricings ADD COLUMN IF NOT EXISTS max_weight_grams integer;
UPDATE agency_pricings
SET max_weight_grams = COALESCE(max_weight_grams, max_weight_kg * 1000)
WHERE EXISTS (
  SELECT 1
  FROM information_schema.columns
  WHERE table_name = 'agency_pricings'
    AND column_name = 'max_weight_kg'
);

UPDATE agency_pricings
SET max_weight_grams = COALESCE(max_weight_grams, 0);

ALTER TABLE agency_pricings ALTER COLUMN price_per_gram_fcfa SET NOT NULL;
ALTER TABLE agency_pricings ALTER COLUMN max_weight_grams SET NOT NULL;

UPDATE settings
SET value = (
  SELECT jsonb_agg(
    jsonb_build_object(
      'minWeightGrams', COALESCE((elem->>'minWeightGrams')::integer, ((elem->>'minKg')::numeric * 1000)::integer),
      'maxWeightGrams', CASE
        WHEN elem ? 'maxWeightGrams' THEN (elem->>'maxWeightGrams')::integer
        WHEN elem->>'maxKg' IS NULL THEN NULL
        ELSE ((elem->>'maxKg')::numeric * 1000)::integer
      END,
      'pricePerKm', (elem->>'pricePerKm')::integer
    )
  )::text
  FROM jsonb_array_elements(value::jsonb) elem
)
WHERE key = 'INTRA_CITY_PRICE_TIERS_FCFA'
  AND value LIKE '%minKg%';

UPDATE calculated_routes
SET routes = (
  SELECT jsonb_agg(
    (
      route
      - 'weightKg'
      || jsonb_build_object(
        'weightGrams',
        COALESCE(
          (route->>'weightGrams')::integer,
          ROUND(((route->>'weightKg')::numeric) * 1000)::integer
        ),
        'steps',
        COALESCE(
          (
            SELECT jsonb_agg(
              (
                step
                - 'pricePerKg'
                || CASE
                  WHEN step ? 'pricePerKg' THEN
                    jsonb_build_object(
                      'pricePerGram',
                      GREATEST(1, ROUND(((step->>'pricePerKg')::numeric) / 1000.0)::integer)
                    )
                  ELSE '{}'::jsonb
                END
              )
            )
            FROM jsonb_array_elements(route->'steps') step
          ),
          '[]'::jsonb
        )
      )
    )
  )
  FROM jsonb_array_elements(routes) route
)
WHERE routes::text LIKE '%weightKg%';

ALTER TABLE transporters DROP COLUMN IF EXISTS capacity_weight;
ALTER TABLE transporters DROP COLUMN IF EXISTS capacity_height;
ALTER TABLE transporters DROP COLUMN IF EXISTS capacity_width;

ALTER TABLE agency_pricings DROP COLUMN IF EXISTS price_per_kg_fcfa;
ALTER TABLE agency_pricings DROP COLUMN IF EXISTS max_weight_kg;

COMMIT;
