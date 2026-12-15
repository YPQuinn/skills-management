package httpapi

import (
	"net/http"

	"skillctl/internal/app"
)

// distributeRequest is one reconciliation request; dry_run selects the
// plan-only mode.
type distributeRequest struct {
	DryRun bool `json:"dry_run"`
}

// adoptRequest names the Skill whose existing link is adopted.
type adoptRequest struct {
	SkillID int64 `json:"skill_id"`
}

// linkRequest names one Skill (skill_id) or multiple Skills (skill_ids) whose
// Managed Links are created or removed.
type linkRequest struct {
	SkillID  int64   `json:"skill_id"`
	SkillIDs []int64 `json:"skill_ids"`
}

// handleInspectTarget runs one fresh coherent Target inspection.
func (s *Server) handleInspectTarget(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	if err := decodeEmptyObject(r); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	st, err := a.InspectTarget(r.Context(), id)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newDistributionStatusJSON(st))
}

// handleDistributeTarget reconciles one Target with its Assignments; a
// valid request always returns 200 with the complete per-item outcomes.
func (s *Server) handleDistributeTarget(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req distributeRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	res, err := a.DistributeTarget(r.Context(), id, req.DryRun)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newDistributionResultJSON(res))
}

// handleAdoptTargetLink explicitly adopts one eligible existing symlink.
func (s *Server) handleAdoptTargetLink(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req adoptRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	if req.SkillID == 0 {
		emitError(w, app.CodeInvalidArgument, "adopt requires a skill_id", http.StatusBadRequest)
		return
	}
	res, err := a.AdoptTargetLink(r.Context(), id, req.SkillID)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newAdoptResultJSON(res))
}

// handleLinkTargetSkill establishes Managed Links for one or more Skills at
// one Target and returns the fresh Distribution Status.
func (s *Server) handleLinkTargetSkill(w http.ResponseWriter, r *http.Request) {
	s.mutateTargetLinks(w, r, func(a *app.App, targetID int64, skillIDs []int64) (*app.DistributionStatus, error) {
		return a.LinkTargetSkills(r.Context(), targetID, skillIDs)
	})
}

// handleUnlinkTargetSkill removes Managed Links for one or more Skills at one
// Target, leaving Assignments in place, and returns the fresh Distribution Status.
func (s *Server) handleUnlinkTargetSkill(w http.ResponseWriter, r *http.Request) {
	s.mutateTargetLinks(w, r, func(a *app.App, targetID int64, skillIDs []int64) (*app.DistributionStatus, error) {
		return a.UnlinkTargetSkills(r.Context(), targetID, skillIDs)
	})
}

func (s *Server) mutateTargetLinks(w http.ResponseWriter, r *http.Request, op func(a *app.App, targetID int64, skillIDs []int64) (*app.DistributionStatus, error)) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	id, ok := targetID(w, r, a)
	if !ok {
		return
	}
	var req linkRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	if req.SkillID != 0 && len(req.SkillIDs) > 0 {
		emitError(w, app.CodeInvalidArgument, "provide either skill_id or skill_ids, not both", http.StatusBadRequest)
		return
	}
	ids := req.SkillIDs
	if req.SkillID != 0 {
		ids = []int64{req.SkillID}
	}
	if len(ids) == 0 {
		emitError(w, app.CodeInvalidArgument, "a skill_id or skill_ids is required", http.StatusBadRequest)
		return
	}
	st, err := op(a, id, ids)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newDistributionStatusJSON(st))
}
