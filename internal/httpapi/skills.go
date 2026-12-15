package httpapi

import (
	"net/http"
	"time"

	"skillctl/internal/app"
)

// skillBindingJSON is one Skill's Source Binding in the REST view. It is
// omitted when the Skill has no Binding (possible after a later Detach).
type skillBindingJSON struct {
	SourceID     int64  `json:"source_id"`
	SourceName   string `json:"source_name"`
	RelativeDir  string `json:"relative_dir"`
	Digest       string `json:"digest"`
	SourceCommit string `json:"source_commit,omitempty"`
	ImportedAt   string `json:"imported_at"`
}

// skillJSON is the REST Skill resource: the list item and the detail share
// one shape. Timestamps are UTC RFC3339Nano strings.
type skillJSON struct {
	ID             int64             `json:"id"`
	Slug           string            `json:"slug"`
	Name           string            `json:"name"`
	Description    string            `json:"description"`
	StoreDigest    string            `json:"store_digest"`
	BaselineDigest string            `json:"baseline_digest"`
	CreatedAt      string            `json:"created_at"`
	UpdatedAt      string            `json:"updated_at"`
	Binding        *skillBindingJSON `json:"binding,omitempty"`

	SyncStatus    string        `json:"sync_status"`
	SyncStale     bool          `json:"sync_stale"`
	SyncCheckedAt string        `json:"sync_checked_at,omitempty"`
	LastSync      *lastSyncJSON `json:"last_sync,omitempty"`

	HasPreviousSnapshot bool     `json:"has_previous_snapshot"`
	Actions             []string `json:"actions,omitempty"`
}

// skillFrontmatterFieldJSON is one YAML frontmatter field of a Skill
// document, in document order. Non-scalar values are YAML text.
type skillFrontmatterFieldJSON struct {
	Key   string `json:"key"`
	Value string `json:"value"`
}

// skillContentJSON is the live Skill Store copy of one Skill's SKILL.md.
type skillContentJSON struct {
	SkillID     int64                       `json:"skill_id"`
	Slug        string                      `json:"slug"`
	Path        string                      `json:"path"`
	Frontmatter []skillFrontmatterFieldJSON `json:"frontmatter"`
	Body        string                      `json:"body"`
}

// setSkillModelInvocationRequest toggles the disable-model-invocation
// frontmatter field of one Skill's live SKILL.md.
type setSkillModelInvocationRequest struct {
	Disabled bool `json:"disabled"`
}

func newSkillJSON(s app.Skill) skillJSON {
	out := skillJSON{
		ID: s.ID, Slug: s.Slug, Name: s.Name, Description: s.Description,
		StoreDigest: s.StoreDigest, BaselineDigest: s.BaselineDigest,
		CreatedAt:  s.CreatedAt.UTC().Format(time.RFC3339Nano),
		UpdatedAt:  s.UpdatedAt.UTC().Format(time.RFC3339Nano),
		SyncStatus: s.SyncStatus, SyncStale: s.SyncStale, LastSync: newLastSyncJSON(s.LastSync),
		HasPreviousSnapshot: s.HasPreviousSnapshot,
		Actions:             s.Actions,
	}
	if s.SyncCheckedAt != nil {
		out.SyncCheckedAt = s.SyncCheckedAt.UTC().Format(time.RFC3339Nano)
	}
	if s.Binding != nil {
		out.Binding = &skillBindingJSON{
			SourceID: s.Binding.SourceID, SourceName: s.Binding.SourceName,
			RelativeDir: s.Binding.RelativeDir, Digest: s.Binding.Digest,
			SourceCommit: s.Binding.SourceCommit,
			ImportedAt:   s.Binding.ImportedAt.UTC().Format(time.RFC3339Nano),
		}
	}
	return out
}

func newSkillContentJSON(c *app.SkillContent) skillContentJSON {
	out := skillContentJSON{
		SkillID:     c.SkillID,
		Slug:        c.Slug,
		Path:        c.Path,
		Frontmatter: make([]skillFrontmatterFieldJSON, 0, len(c.Frontmatter)),
		Body:        c.Body,
	}
	for _, f := range c.Frontmatter {
		out.Frontmatter = append(out.Frontmatter, skillFrontmatterFieldJSON{Key: f.Key, Value: f.Value})
	}
	return out
}

func (s *Server) handleListSkills(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	items, err := a.ListSkills()
	if err != nil {
		writeAppError(w, err)
		return
	}
	out := make([]skillJSON, 0, len(items))
	for _, it := range items {
		out = append(out, newSkillJSON(it))
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": out, "total": len(out)})
}

func (s *Server) handleShowSkill(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := skillID(w, r, a)
	if !ok {
		return
	}
	sk, err := a.ShowSkill(id)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newSkillJSON(*sk))
}

func (s *Server) handleSkillContent(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := skillID(w, r, a)
	if !ok {
		return
	}
	c, err := a.SkillContent(id)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newSkillContentJSON(c))
}

func (s *Server) handleSetSkillModelInvocation(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := skillID(w, r, a)
	if !ok {
		return
	}
	var req setSkillModelInvocationRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	c, err := a.SetSkillModelInvocationDisabled(r.Context(), id, req.Disabled)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newSkillContentJSON(c))
}

// skillID resolves the {id} route parameter as either a numeric id or a Skill slug.
func skillID(w http.ResponseWriter, r *http.Request, a *app.App) (int64, bool) {
	id, err := a.ResolveSkillArg(urlParamUnescaped(r, "id"))
	if err != nil {
		writeAppError(w, err)
		return 0, false
	}
	return id, true
}
