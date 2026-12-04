-- Apply once to an existing database after 001-003; preserves existing data.
-- Select the intended database before running this migration.
-- Current study year is separate from graduation_year. Domains are a JSON list.
ALTER TABLE users
  ADD COLUMN academic_year TINYINT UNSIGNED NULL AFTER graduation_year,
  ADD COLUMN all_domains JSON NULL AFTER academic_year;
