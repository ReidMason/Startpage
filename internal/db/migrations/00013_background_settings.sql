-- +goose Up
ALTER TABLE settings
    ADD COLUMN background_enabled boolean NOT NULL DEFAULT true,
    ADD COLUMN background_blur integer NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE settings
    DROP COLUMN background_blur,
    DROP COLUMN background_enabled;
