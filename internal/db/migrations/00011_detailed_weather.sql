-- +goose Up
ALTER TABLE settings ADD COLUMN detailed_weather boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE settings DROP COLUMN detailed_weather;
