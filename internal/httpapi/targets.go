package httpapi

import (
	"net/http"
	"time"

	"skillctl/internal/app"
)

// targetJSON is the REST Target resource. ProjectRoot is present only for
// project-scope Targets.
type targetJSON struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Path        string `json:"path"`
	Adapter     string `json:"adapter"`
	Scope       string `json:"scope"`
	ProjectRoot string `json:"project_root,omitempty"`
	CreatedAt   string `json:"created_at"`
	UpdatedAt   string `json:"updated_at"`
	LastResult  string `json:"last_result,omitempty"`
	Stale       bool   `json:"stale,omitempty"`
}

// targetViewJSON is the Target detail: identity, compatible adapters, its
// direct Skill and Group Assignments, and the expanded desired set.
type targetViewJSON struct {
	targetJSON
	CompatibleAdapters []string                `json:"compatible_adapters,omitempty"`
	DirectSkills       []assignmentJSON        `json:"direct_skills"`
	Groups             []assignmentJSON        `json:"groups"`
	DesiredSkills      []desiredSkillJSON      `json:"desired_skills"`
	Distribution       *distributionStatusJSON `json:"distribution,omitempty"`
}

// createTargetRequest is one Target registration: either a built-in
// adapter with a scope (plus a project root for project scope) or a custom
// path. The application validates the exclusive forms.
type createTargetRequest struct {
	Name        string `json:"name"`
	Adapter     string `json:"adapter"`
	Scope       string `json:"scope"`
	ProjectRoot string `json:"project_root"`
	Path        string `json:"path"`
}

func newTargetJSON(t app.Target) targetJSON {
	return targetJSON{
		ID: t.ID, Name: t.Name, Path: t.Path, Adapter: t.Adapter, Scope: t.Scope,
		ProjectRoot: t.ProjectRoot,
		CreatedAt:   t.CreatedAt.UTC().Format(time.RFC3339Nano),
		UpdatedAt:   t.UpdatedAt.UTC().Format(time.RFC3339Nano),
		LastResult:  t.LastResult,
		Stale:       t.Stale,
	}
}

func newTargetViewJSON(t *app.TargetView) targetViewJSON {
	out := targetViewJSON{
		targetJSON:         newTargetJSON(t.Target),
		CompatibleAdapters: t.CompatibleAdapters,
		DirectSkills:       make([]assignmentJSON, 0, len(t.DirectSkills)),
		Groups:             make([]assignmentJSON, 0, len(t.Groups)),
		DesiredSkills:      make([]desiredSkillJSON, 0, len(t.DesiredSkills)),
	}
	for _, a := range t.DirectSkills {
		out.DirectSkills = append(out.DirectSkills, newAssignmentJSON(a))
	}
	for _, a := range t.Groups {
		out.Groups = append(out.Groups, newAssignmentJSON(a))
	}
	for _, d := range t.DesiredSkills {
		item := desiredSkillJSON{ID: d.ID, Slug: d.Slug, Name: d.Name, Reasons: make([]desireReasonJSON, 0, len(d.Reasons))}
		for _, r := range d.Reasons {
			item.Reasons = append(item.Reasons, desireReasonJSON{
				AssignmentID: r.AssignmentID, Kind: r.Kind, GroupID: r.GroupID, GroupName: r.GroupName,
			})
		}
		out.DesiredSkills = append(out.DesiredSkills, item)
	}
	if t.Distribution != nil {
		d := newDistributionStatusJSON(t.Distribution)
		out.Distribution = &d
	}
	return out
}

func (s *Server) handleListTargets(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	items, err := a.ListTargets()
	if err != nil {
		writeAppError(w, err)
		return
	}
	out := make([]targetJSON, 0, len(items))
	for _, t := range items {
		out = append(out, newTargetJSON(t))
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": out, "total": len(out)})
}

func (s *Server) handleRegisterTarget(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	var req createTargetRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	view, err := a.RegisterTarget(app.TargetInput{
		Name: req.Name, Adapter: req.Adapter, Scope: req.Scope,
		ProjectRoot: req.ProjectRoot, Path: req.Path,
	})
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newTargetViewJSON(view))
}

func (s *Server) handleShowTarget(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	view, err := a.ShowTarget(id)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newTargetViewJSON(view))
}

// targetID resolves the {id} route parameter as either a numeric id or a Target name.
func targetID(w http.ResponseWriter, r *http.Request, a *app.App) (int64, bool) {
	id, err := a.ResolveTargetArg(urlParamUnescaped(r, "id"))
	if err != nil {
		writeAppError(w, err)
		return 0, false
	}
	return id, true
}
