-- name: LockUser :exec
SELECT id FROM users WHERE id = $1 FOR UPDATE;

-- name: CreateFirstGroupIfNone :exec
INSERT INTO groups (user_id, position)
SELECT @user_id, 0
WHERE NOT EXISTS (SELECT 1 FROM groups WHERE user_id = @user_id);

-- name: ListGroups :many
SELECT id, name, style, collapsed
FROM groups
WHERE user_id = $1
ORDER BY position, id;

-- name: ListLiveApps :many
SELECT a.id, a.group_id, a.name, a.url, a.icon_name, a.icon_svg
FROM apps a
JOIN groups g ON g.id = a.group_id
WHERE g.user_id = $1 AND a.deleted_at IS NULL
ORDER BY a.position, a.id;

-- name: FirstGroupID :one
SELECT id FROM groups WHERE user_id = $1 ORDER BY position, id LIMIT 1;

-- name: CreateApp :one
INSERT INTO apps (group_id, name, url, icon_name, icon_svg, position)
SELECT g.id, @name, @url, @icon_name, @icon_svg,
       COALESCE((SELECT max(position) + 1 FROM apps WHERE group_id = g.id), 0)
FROM groups g
WHERE g.id = @group_id AND g.user_id = @user_id
RETURNING id, name, url, icon_name, icon_svg;

-- name: UpdateApp :one
UPDATE apps SET name = @name, url = @url, icon_name = @icon_name, icon_svg = @icon_svg
WHERE apps.id = @id AND apps.deleted_at IS NULL
  AND apps.group_id IN (SELECT g.id FROM groups g WHERE g.user_id = @user_id)
RETURNING id, name, url, icon_name, icon_svg;

-- name: DeleteApp :execrows
UPDATE apps SET deleted_at = now()
WHERE apps.id = @id AND apps.deleted_at IS NULL
  AND apps.group_id IN (SELECT g.id FROM groups g WHERE g.user_id = @user_id);

-- name: RenumberGroupAppsAfterRestore :exec
WITH ordered AS (
    SELECT a.id, row_number() OVER (ORDER BY a.position, (a.id <> @id), a.id) - 1 AS new_position
    FROM apps a
    WHERE a.deleted_at IS NULL
      AND a.group_id = (SELECT d.group_id FROM apps d WHERE d.id = @id)
)
UPDATE apps SET position = ordered.new_position
FROM ordered
WHERE apps.id = ordered.id AND apps.position <> ordered.new_position;

-- name: RestoreApp :one
UPDATE apps SET deleted_at = NULL
WHERE apps.id = @id AND apps.deleted_at IS NOT NULL
  AND apps.group_id IN (SELECT g.id FROM groups g WHERE g.user_id = @user_id)
RETURNING id, name, url, icon_name, icon_svg;

-- name: CreateGroup :one
INSERT INTO groups (user_id, name, position)
VALUES (@user_id, @name, COALESCE((SELECT max(position) + 1 FROM groups WHERE user_id = @user_id), 0))
RETURNING id, name, style, collapsed;

-- name: UpdateGroup :execrows
UPDATE groups SET
    name = COALESCE(sqlc.narg('name'), name),
    style = COALESCE(sqlc.narg('style'), style),
    collapsed = COALESCE(sqlc.narg('collapsed'), collapsed)
WHERE id = @id AND user_id = @user_id;

-- name: GetSettings :one
SELECT COALESCE(s.search_engine, @default_search_engine::text)::text AS search_engine,
       COALESCE(s.show_name_in_greeting, false)::boolean AS show_name_in_greeting,
       COALESCE(s.search_placeholder, @default_search_placeholder::text)::text AS search_placeholder,
       COALESCE(s.calendar_link, '')::text AS calendar_link,
       COALESCE(s.show_weather, false)::boolean AS show_weather,
       COALESCE(s.detailed_weather, false)::boolean AS detailed_weather,
       t.id AS theme_id,
       s.background_image_id,
       COALESCE(s.background_enabled, true)::boolean AS background_enabled,
       COALESCE(s.background_blur, 0)::integer AS background_blur,
       COALESCE(s.card_opacity, 100)::integer AS card_opacity,
       COALESCE(s.card_blur, 0)::integer AS card_blur,
       COALESCE(s.capitalise_app_names, false)::boolean AS capitalise_app_names
FROM (SELECT) one_row
LEFT JOIN settings s ON s.user_id = @user_id
LEFT JOIN themes t ON t.id = s.theme_id AND t.deleted_at IS NULL;

-- name: UpdateSettings :exec
INSERT INTO settings (user_id, search_engine, show_name_in_greeting, search_placeholder, theme_id, show_weather, detailed_weather, background_image_id, background_enabled, background_blur, card_opacity, card_blur, calendar_link, capitalise_app_names)
VALUES (@user_id, COALESCE(sqlc.narg('search_engine')::text, @default_search_engine::text), COALESCE(sqlc.narg('show_name_in_greeting')::boolean, false), COALESCE(sqlc.narg('search_placeholder')::text, @default_search_placeholder::text), sqlc.narg('theme_id')::bigint, COALESCE(sqlc.narg('show_weather')::boolean, false), COALESCE(sqlc.narg('detailed_weather')::boolean, false), sqlc.narg('background_image_id')::bigint, COALESCE(sqlc.narg('background_enabled')::boolean, true), COALESCE(sqlc.narg('background_blur')::integer, 0), COALESCE(sqlc.narg('card_opacity')::integer, 100), COALESCE(sqlc.narg('card_blur')::integer, 0), COALESCE(sqlc.narg('calendar_link')::text, ''), COALESCE(sqlc.narg('capitalise_app_names')::boolean, false))
ON CONFLICT (user_id) DO UPDATE SET
    search_engine = COALESCE(sqlc.narg('search_engine')::text, settings.search_engine),
    show_name_in_greeting = COALESCE(sqlc.narg('show_name_in_greeting')::boolean, settings.show_name_in_greeting),
    search_placeholder = COALESCE(sqlc.narg('search_placeholder')::text, settings.search_placeholder),
    show_weather = COALESCE(sqlc.narg('show_weather')::boolean, settings.show_weather),
    detailed_weather = COALESCE(sqlc.narg('detailed_weather')::boolean, settings.detailed_weather),
    theme_id = CASE WHEN @set_theme_id::boolean THEN sqlc.narg('theme_id')::bigint ELSE settings.theme_id END,
    background_image_id = CASE WHEN @set_background_image_id::boolean THEN sqlc.narg('background_image_id')::bigint ELSE settings.background_image_id END,
    background_enabled = COALESCE(sqlc.narg('background_enabled')::boolean, settings.background_enabled),
    background_blur = COALESCE(sqlc.narg('background_blur')::integer, settings.background_blur),
    card_opacity = COALESCE(sqlc.narg('card_opacity')::integer, settings.card_opacity),
    card_blur = COALESCE(sqlc.narg('card_blur')::integer, settings.card_blur),
    calendar_link = COALESCE(sqlc.narg('calendar_link')::text, settings.calendar_link),
    capitalise_app_names = COALESCE(sqlc.narg('capitalise_app_names')::boolean, settings.capitalise_app_names);

-- name: ThemeIsLive :one
SELECT EXISTS (SELECT 1 FROM themes WHERE id = $1 AND deleted_at IS NULL);

-- name: ListLiveThemes :many
SELECT id, name, mode, background, foreground, card, card_foreground, primary_color, primary_foreground,
       secondary, secondary_foreground, muted, muted_foreground, accent, accent_foreground,
       destructive, border, input, ring
FROM themes
WHERE deleted_at IS NULL
ORDER BY id;
