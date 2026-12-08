-- +goose Up
CREATE TABLE background_images (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    content_type text NOT NULL,
    image        bytea NOT NULL,
    thumbnail    bytea NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX background_images_user_id ON background_images (user_id);

ALTER TABLE settings ADD COLUMN background_image_id bigint REFERENCES background_images (id) ON DELETE SET NULL;

-- +goose Down
ALTER TABLE settings DROP COLUMN background_image_id;
DROP TABLE background_images;
