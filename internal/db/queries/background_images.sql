-- name: CreateBackgroundImage :one
INSERT INTO background_images (user_id, content_type, image, thumbnail)
VALUES (@user_id, @content_type, @image, @thumbnail)
RETURNING id;

-- name: EvictBackgroundImages :exec
DELETE FROM background_images WHERE id IN (
    SELECT b.id FROM background_images b
    LEFT JOIN settings s ON s.user_id = b.user_id AND s.background_image_id = b.id
    WHERE b.user_id = @user_id
    ORDER BY (s.user_id IS NOT NULL) DESC, b.last_used_at DESC, b.id DESC
    OFFSET @keep::integer
);

-- name: ListBackgroundImageIDs :many
SELECT id FROM background_images WHERE user_id = @user_id ORDER BY id DESC;

-- name: DeleteBackgroundImage :execrows
DELETE FROM background_images WHERE id = @id AND user_id = @user_id;

-- name: GetBackgroundImage :one
SELECT content_type, image FROM background_images WHERE id = @id AND user_id = @user_id;

-- name: GetBackgroundThumbnail :one
SELECT thumbnail FROM background_images WHERE id = @id AND user_id = @user_id;

-- name: UseBackgroundImage :execrows
UPDATE background_images SET last_used_at = now() WHERE id = @id AND user_id = @user_id;
