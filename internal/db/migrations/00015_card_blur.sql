-- +goose Up
ALTER TABLE settings
    ADD COLUMN card_blur integer NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE settings
    DROP COLUMN card_blur;
