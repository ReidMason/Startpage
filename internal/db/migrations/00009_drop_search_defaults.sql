-- +goose Up
ALTER TABLE settings
    ALTER COLUMN search_engine DROP DEFAULT,
    ALTER COLUMN search_placeholder DROP DEFAULT;

-- +goose Down
ALTER TABLE settings
    ALTER COLUMN search_engine SET DEFAULT 'https://www.google.com/search?q=',
    ALTER COLUMN search_placeholder SET DEFAULT 'Search...';
