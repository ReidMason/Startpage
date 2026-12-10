-- +goose Up
ALTER TABLE settings ADD COLUMN capitalise_app_names boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE settings DROP COLUMN capitalise_app_names;
