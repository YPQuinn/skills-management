package httpapi

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"path/filepath"

	"github.com/go-chi/chi/v5"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

type statusResponse struct {
	State   string `json:"state"`
	Message string `json:"message,omitempty"`
}

type setupRequest struct {
	StorePath    string `json:"store_path"`
	RecoverStore bool   `json:"recover_store"`
}

func (s *Server) handleStatus(w http.ResponseWriter, r *http.Request) {
	st, err := s.bm.Detect()
	resp := statusResponse{State: string(st)}
	if err != nil {
		resp.Message = err.Error()
	}
	writeJSON(w, http.StatusOK, resp)
}

// handleSetup runs the shared Initialize use case and transitions the
// running manager without a restart.
func (s *Server) handleSetup(w http.ResponseWriter, r *http.Request) {
	var req setupRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	if req.StorePath != "" && !filepath.IsAbs(req.StorePath) {
		emitError(w, app.CodeInvalidArgument, "store_path must be an absolute path", http.StatusBadRequest)
		return
	}

	if req.RecoverStore {
		if req.StorePath != "" {
			emitError(w, app.CodeInvalidArgument, "store_path cannot be combined with recover_store", http.StatusBadRequest)
			return
		}
		result, err := s.bm.RecoverStore()
		if err != nil {
			writeAppError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, setupRecoveryResponse{
			State:             string(bootstrap.StateReady),
			Recovered:         result.Recovered,
			Skipped:           result.Skipped,
			PreservedInternal: result.PreservedInternal,
			Unrecoverable:     result.Unrecoverable,
		})
		return
	}

	st, err := s.bm.Detect()
	if err != nil {
		writeAppError(w, err)
		return
	}
	switch st {
	case bootstrap.StateReady:
		emitError(w, app.CodeAlreadyInitialized, "Skill Manager is already initialized", http.StatusConflict)
		return
	case bootstrap.StateMissing:
		emitError(w, app.CodeStateMissing, "state database is missing; fix or remove the configuration to reinitialize", http.StatusConflict)
		return
	}

	if err := s.bm.Initialize(req.StorePath); err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, statusResponse{State: string(bootstrap.StateReady)})
}

type setupRecoveryResponse struct {
	State             string                  `json:"state"`
	Recovered         []app.RecoveredSkill    `json:"recovered"`
	Skipped           []app.SkippedStoreEntry `json:"skipped"`
	PreservedInternal []string                `json:"preserved_internal"`
	Unrecoverable     []string                `json:"unrecoverable"`
}

func handleAPINotFound(w http.ResponseWriter, r *http.Request) {
	emitError(w, codeNotFound, "API route not found", http.StatusNotFound)
}

// decodeJSON decodes exactly one JSON value and rejects unknown fields.
func decodeJSON(r *http.Request, v any) error {
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		return err
	}
	if _, err := dec.Token(); err != io.EOF {
		return errors.New("unexpected data after JSON body")
	}
	return nil
}

// decodeObject decodes exactly one JSON object into v, rejecting null,
// non-objects, unknown fields, and trailing data.
func decodeObject(r *http.Request, v any) error {
	var raw json.RawMessage
	if err := decodeJSON(r, &raw); err != nil {
		return err
	}
	trimmed := bytes.TrimSpace(raw)
	if len(trimmed) == 0 || trimmed[0] != '{' {
		return errors.New("body must be a JSON object")
	}
	dec := json.NewDecoder(bytes.NewReader(trimmed))
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		return err
	}
	if _, err := dec.Token(); err != io.EOF {
		return errors.New("unexpected data after JSON body")
	}
	return nil
}

// decodeEmptyObject strictly decodes the body of a parameter-less mutation
// as exactly one empty JSON object.
func decodeEmptyObject(r *http.Request) error {
	var body struct{}
	return decodeObject(r, &body)
}

// urlParamUnescaped returns one chi route parameter, unescaping only when
// chi matched against r.URL.RawPath (when RawPath is empty, chi already
// extracted the parameter from the decoded r.URL.Path).
func urlParamUnescaped(r *http.Request, key string) string {
	raw := chi.URLParam(r, key)
	if r.URL.RawPath == "" {
		return raw
	}
	if unescaped, err := url.PathUnescape(raw); err == nil {
		return unescaped
	}
	return raw
}
