-- Run ONCE against an existing CSESA database before deploying member imports.
-- Select the intended database first (USE your_database;).
-- Select the intended database (USE your_database;).
-- Widens the column only, so existing rows are preserved; imported events may reference full image URLs.
-- Skip this migration on databases already initialized with the updated schema.sql.
ALTER TABLE events MODIFY COLUMN image_path VARCHAR(2048) NULL;
