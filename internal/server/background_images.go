package server

import (
	"errors"
	"io"
	"net/http"

	"github.com/jackc/pgx/v5"

	"github.com/ReidMason/startpage/internal/db/dbgen"
)

const (
	maxImageBytes     = 5 << 20
	maxThumbnailBytes = 256 << 10
)

func (s *startpage) uploadBackgroundImage(w http.ResponseWriter, r *http.Request, userID int64) {
	const formOverhead = 64 << 10
	r.Body = http.MaxBytesReader(w, r.Body, maxImageBytes+maxThumbnailBytes+formOverhead)
	var tooLarge *http.MaxBytesError
	if err := r.ParseMultipartForm(maxImageBytes + maxThumbnailBytes); errors.As(err, &tooLarge) {
		http.Error(w, "upload is too large", http.StatusRequestEntityTooLarge)
		return
	} else if err != nil {
		http.Error(w, "invalid multipart body", http.StatusBadRequest)
		return
	}
	defer r.MultipartForm.RemoveAll() //nolint:errcheck // best-effort temp file cleanup
	image, ok := s.imagePart(w, r, "image", maxImageBytes)
	if !ok {
		return
	}
	thumbnail, ok := s.imagePart(w, r, "thumbnail", maxThumbnailBytes)
	if !ok {
		return
	}
	id, err := s.auth.queries.CreateBackgroundImage(r.Context(), dbgen.CreateBackgroundImageParams{
		UserID: userID, ContentType: http.DetectContentType(image), Image: image, Thumbnail: thumbnail,
	})
	if err != nil {
		s.auth.internalError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]int64{"id": id})
}

func (s *startpage) imagePart(w http.ResponseWriter, r *http.Request, field string, limit int64) ([]byte, bool) {
	file, header, err := r.FormFile(field)
	if err != nil {
		http.Error(w, field+" is required", http.StatusBadRequest)
		return nil, false
	}
	defer file.Close()
	if header.Size > limit {
		http.Error(w, field+" is too large", http.StatusRequestEntityTooLarge)
		return nil, false
	}
	data, err := io.ReadAll(file)
	if err != nil {
		s.auth.internalError(w, err)
		return nil, false
	}
	switch http.DetectContentType(data) {
	case "image/jpeg", "image/png", "image/webp":
		return data, true
	}
	http.Error(w, field+" must be JPEG, PNG or WebP", http.StatusUnsupportedMediaType)
	return nil, false
}

func (s *startpage) backgroundImage(w http.ResponseWriter, r *http.Request, userID int64) {
	id, ok := pathID(w, r, http.StatusNotFound, "background image not found")
	if !ok {
		return
	}
	row, err := s.auth.queries.GetBackgroundImage(r.Context(), dbgen.GetBackgroundImageParams{ID: id, UserID: userID})
	s.serveImage(w, row.ContentType, row.Image, err)
}

func (s *startpage) backgroundThumbnail(w http.ResponseWriter, r *http.Request, userID int64) {
	id, ok := pathID(w, r, http.StatusNotFound, "background image not found")
	if !ok {
		return
	}
	data, err := s.auth.queries.GetBackgroundThumbnail(r.Context(), dbgen.GetBackgroundThumbnailParams{ID: id, UserID: userID})
	s.serveImage(w, http.DetectContentType(data), data, err)
}

func (s *startpage) serveImage(w http.ResponseWriter, contentType string, data []byte, err error) {
	if errors.Is(err, pgx.ErrNoRows) {
		http.Error(w, "background image not found", http.StatusNotFound)
		return
	}
	if err != nil {
		s.auth.internalError(w, err)
		return
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Cache-Control", "private, max-age=31536000, immutable")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	_, _ = w.Write(data)
}
