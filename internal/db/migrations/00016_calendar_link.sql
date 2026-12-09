-- +goose Up
ALTER TABLE settings ADD COLUMN calendar_link text NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE settings DROP COLUMN calendar_link;
