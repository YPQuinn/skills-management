package httpapi

import (
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"

	"skillctl/internal/app"
)

// assignmentJSON is one Target Assignment with its resolved subject.
type assignmentJSON struct {
	ID        int64         `json:"id"`
	Kind      string        `json:"kind"`
	Skill     *skillRefJSON `json:"skill,omitempty"`
	Group     *groupRefJSON `json:"group,omitempty"`
	CreatedAt string        `json:"created_at"`
}

// groupRefJSON is the minimal Group identity for Assignment views.
type groupRefJSON struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

// desireReasonJSON is one contributing Assignment in the desired set.
type desireReasonJSON struct {
	AssignmentID int64  `json:"assignment_id"`
	Kind         string `json:"kind"`
	GroupID      int64  `json:"group_id,omitempty"`
	GroupName    string `json:"group_name,omitempty"`
}

// desiredSkillJSON is one desired Skill with its reasons.
type desiredSkillJSON struct {
	ID      int64              `json:"id"`
	Slug    string             `json:"slug"`
	Name    string             `json:"name"`
	Reasons []desireReasonJSON `json:"reasons"`
}

// createAssignmentRequest is one Assignment: exactly one of skill_id or
// group_id, selected by kind.
type createAssignmentRequest struct {
	Kind    string `json:"kind"`
	SkillID int64  `json:"skill_id"`
	GroupID int64  `json:"group_id"`
}

// batchAssignmentsRequest assigns multiple Skills or Groups to one Target.
type batchAssignmentsRequest struct {
	Kind     string  `json:"kind"`
	SkillIDs []int64 `json:"skill_ids"`
	GroupIDs []int64 `json:"group_ids"`
}

// deleteAssignmentsRequest removes multiple Assignments by id from one Target.
type deleteAssignmentsRequest struct {
	AssignmentIDs []int64 `json:"assignment_ids"`
}

func newAssignmentJSON(a app.AssignmentView) assignmentJSON {
	out := assignmentJSON{
		ID: a.ID, Kind: a.Kind,
		CreatedAt: a.CreatedAt.UTC().Format(time.RFC3339Nano),
	}
	if a.Skill != nil {
		out.Skill = &skillRefJSON{ID: a.Skill.ID, Slug: a.Skill.Slug, Name: a.Skill.Name}
	}
	if a.Group != nil {
		out.Group = &groupRefJSON{ID: a.Group.ID, Name: a.Group.Name}
	}
	return out
}

func (s *Server) handleCreateAssignment(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req createAssignmentRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	as, err := a.AssignTarget(id, app.AssignInput{Kind: req.Kind, SkillID: req.SkillID, GroupID: req.GroupID})
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newAssignmentJSON(*as))
}

func (s *Server) handleCreateAssignmentsBatch(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req batchAssignmentsRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	var subjectIDs []int64
	switch req.Kind {
	case "skill":
		if len(req.GroupIDs) > 0 {
			emitError(w, app.CodeInvalidArgument, "skill Assignments cannot include group_ids", http.StatusBadRequest)
			return
		}
		subjectIDs = req.SkillIDs
	case "group":
		if len(req.SkillIDs) > 0 {
			emitError(w, app.CodeInvalidArgument, "group Assignments cannot include skill_ids", http.StatusBadRequest)
			return
		}
		subjectIDs = req.GroupIDs
	}
	view, err := a.AssignTargetBatch(id, req.Kind, subjectIDs)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newTargetViewJSON(view))
}

func (s *Server) handleDeleteAssignment(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	assignmentID, err := strconv.ParseInt(chi.URLParam(r, "assignmentID"), 10, 64)
	if err != nil {
		emitError(w, app.CodeNotFound, "Assignment not found", http.StatusNotFound)
		return
	}
	view, err := a.UnassignTargetByID(id, assignmentID)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newTargetViewJSON(view))
}

func (s *Server) handleDeleteAssignmentsBatch(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req deleteAssignmentsRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	view, err := a.UnassignTargetByIDs(id, req.AssignmentIDs)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newTargetViewJSON(view))
}
