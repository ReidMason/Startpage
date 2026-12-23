-- +goose Up
ALTER TABLE themes ADD COLUMN mode text NOT NULL DEFAULT 'light' CHECK (mode IN ('light', 'dark'));
UPDATE themes SET mode = 'dark' WHERE name IN ('dark', 'catppuccin-mocha', 'tokyo-night');
ALTER TABLE themes ALTER COLUMN mode DROP DEFAULT;

-- +goose Down
ALTER TABLE themes DROP COLUMN mode;
