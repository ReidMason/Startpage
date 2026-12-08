-- name: CreateBackgroundImage :one
INSERT INTO background_images (user_id, content_type, image, thumbnail)
VALUES (@user_id, @content_type, @image, @thumbnail)
RETURNING id;

-- name: GetBackgroundImage :one
SELECT content_type, image FROM background_images WHERE id = @id AND user_id = @user_id;

-- name: GetBackgroundThumbnail :one
SELECT thumbnail FROM background_images WHERE id = @id AND user_id = @user_id;

-- name: OwnsBackgroundImage :one
SELECT EXISTS (SELECT 1 FROM background_images WHERE id = @id AND user_id = @user_id);
