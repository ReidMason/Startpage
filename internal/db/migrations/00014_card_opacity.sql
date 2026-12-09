-- +goose Up
ALTER TABLE settings
    ADD COLUMN card_opacity integer NOT NULL DEFAULT 100;

-- +goose Down
ALTER TABLE settings
    DROP COLUMN card_opacity;
