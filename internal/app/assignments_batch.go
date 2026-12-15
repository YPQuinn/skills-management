package app

import (
	"database/sql"
	"errors"
	"time"

	"skillctl/internal/state"
)

// AssignTargetBatch declares multiple Skills or Groups on one Target in a
// single transaction and returns the refreshed Target view. Re-assigning an
// already-assigned subject is a no-op.
func (a *App) AssignTargetBatch(targetID int64, kind string, subjectIDs []int64) (*TargetView, error) {
	if _, err := state.GetTargetByID(a.db, targetID); errors.Is(err, sql.ErrNoRows) {
		return nil, Errorf(CodeNotFound, "Target %d not found", targetID)
	} else if err != nil {
		return nil, Errorf(CodeInternal, "reading Target %d: %v", targetID, err)
	}
	if kind != "skill" && kind != "group" {
		return nil, Errorf(CodeInvalidArgument, "Assignment kind must be %q or %q", "skill", "group")
	}
	ids, err := dedupePositiveIDs(subjectIDs, "Assignment subject ids")
	if err != nil {
		return nil, err
	}
	switch kind {
	case "skill":
		held, err := a.acquireStoreSharedLock()
		if err != nil {
			return nil, err
		}
		defer held.Unlock()
		for _, id := range ids {
			if _, err := state.GetSkillDetailByID(a.db, id); errors.Is(err, sql.ErrNoRows) {
				return nil, Errorf(CodeNotFound, "Skill %d not found", id)
			} else if err != nil {
				return nil, Errorf(CodeInternal, "reading Skill %d: %v", id, err)
			}
		}
	case "group":
		for _, id := range ids {
			if _, err := state.GetGroupByID(a.db, id); errors.Is(err, sql.ErrNoRows) {
				return nil, Errorf(CodeNotFound, "Group %d not found", id)
			} else if err != nil {
				return nil, Errorf(CodeInternal, "reading Group %d: %v", id, err)
			}
		}
	}
	if err := state.InsertAssignmentsBatch(a.db, targetID, kind, ids, time.Now().UTC()); err != nil {
		return nil, Errorf(CodeInternal, "saving Assignments: %v", err)
	}
	return a.ShowTarget(targetID)
}

// UnassignTargetByIDs removes multiple Assignments belonging to one Target
// in a single transaction and returns the refreshed Target view.
func (a *App) UnassignTargetByIDs(targetID int64, assignmentIDs []int64) (*TargetView, error) {
	if _, err := state.GetTargetByID(a.db, targetID); errors.Is(err, sql.ErrNoRows) {
		return nil, Errorf(CodeNotFound, "Target %d not found", targetID)
	} else if err != nil {
		return nil, Errorf(CodeInternal, "reading Target %d: %v", targetID, err)
	}
	ids, err := dedupePositiveIDs(assignmentIDs, "assignment_ids")
	if err != nil {
		return nil, err
	}
	for _, id := range ids {
		d, err := state.GetAssignmentByID(a.db, id)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, Errorf(CodeNotFound, "Assignment %d not found", id)
		}
		if err != nil {
			return nil, Errorf(CodeInternal, "reading Assignment %d: %v", id, err)
		}
		if d.TargetID != targetID {
			return nil, Errorf(CodeNotFound, "Assignment %d does not belong to Target %d", id, targetID)
		}
	}
	if err := state.DeleteAssignmentsByIDs(a.db, targetID, ids); errors.Is(err, sql.ErrNoRows) {
		return nil, Errorf(CodeNotFound, "one or more Assignments on Target %d were not found", targetID)
	} else if err != nil {
		return nil, Errorf(CodeInternal, "removing Assignments: %v", err)
	}
	return a.ShowTarget(targetID)
}

func dedupePositiveIDs(raw []int64, field string) ([]int64, error) {
	if len(raw) == 0 {
		return nil, Errorf(CodeInvalidArgument, "%s must not be empty", field)
	}
	seen := make(map[int64]bool, len(raw))
	out := make([]int64, 0, len(raw))
	for _, id := range raw {
		if id <= 0 {
			return nil, Errorf(CodeInvalidArgument, "%s must contain positive ids", field)
		}
		if seen[id] {
			continue
		}
		seen[id] = true
		out = append(out, id)
	}
	return out, nil
}
