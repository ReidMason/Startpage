-- +goose Up
ALTER TABLE settings ADD COLUMN show_weather boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE settings DROP COLUMN show_weather;
