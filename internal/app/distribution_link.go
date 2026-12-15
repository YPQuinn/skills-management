package app

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"skillctl/internal/distribution"
	"skillctl/internal/state"
)

// LinkTargetSkill establishes the Managed Link for one desired Skill at one
// Target, without reconciling the rest. Linking an already-linked Skill is a
// no-op. It returns the fresh Distribution Status.
func (a *App) LinkTargetSkill(ctx context.Context, targetID, skillID int64) (*DistributionStatus, error) {
	return a.LinkTargetSkills(ctx, targetID, []int64{skillID})
}

// UnlinkTargetSkill removes the Managed Link for one Skill at one Target
// while leaving the Assignment in place, or removes an orphaned Managed Link
// whose desired state is absent. Unlinking an already-missing link is a
// no-op. It returns the fresh Distribution Status.
func (a *App) UnlinkTargetSkill(ctx context.Context, targetID, skillID int64) (*DistributionStatus, error) {
	return a.UnlinkTargetSkills(ctx, targetID, []int64{skillID})
}

// LinkTargetSkills establishes Managed Links for multiple desired Skills at
// one Target under a single lock acquisition and two inspections (before and
// after), then persists the Target distribution outcome.
func (a *App) LinkTargetSkills(ctx context.Context, targetID int64, skillIDs []int64) (*DistributionStatus, error) {
	return a.mutateTargetLinks(ctx, targetID, skillIDs, true)
}

// UnlinkTargetSkills removes Managed Links for multiple Skills at one Target
// under a single lock acquisition and two inspections (before and after),
// allowing removal of orphaned desired=absent Managed Links, then persists
// the Target distribution outcome.
func (a *App) UnlinkTargetSkills(ctx context.Context, targetID int64, skillIDs []int64) (*DistributionStatus, error) {
	return a.mutateTargetLinks(ctx, targetID, skillIDs, false)
}

func (a *App) mutateTargetLinks(ctx context.Context, targetID int64, skillIDs []int64, create bool) (*DistributionStatus, error) {
	ids, err := dedupePositiveIDs(skillIDs, "skill_ids")
	if err != nil {
		return nil, err
	}
	t, err := a.lockedTargetForLinks(targetID, ids)
	if err != nil {
		return nil, err
	}
	held, err := a.acquireStoreSharedLock()
	if err != nil {
		return nil, err
	}
	defer held.Unlock()
	targetHeld, err := a.acquireTargetLock(t.ID)
	if err != nil {
		return nil, err
	}
	defer targetHeld.Unlock()
	if err := a.resolveTargetIntents(t.ID); err != nil {
		return nil, err
	}
	return a.executeTargetLinksLocked(ctx, t, ids, create)
}

// lockedTargetForLinks resolves the Target and confirms every Skill exists,
// mapping missing rows to CodeNotFound before any lock is taken.
func (a *App) lockedTargetForLinks(targetID int64, skillIDs []int64) (*state.Target, error) {
	t, err := state.GetTargetByID(a.db, targetID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, Errorf(CodeNotFound, "Target %d not found", targetID)
	}
	if err != nil {
		return nil, Errorf(CodeInternal, "reading Target %d: %v", targetID, err)
	}
	for _, skillID := range skillIDs {
		if _, err := state.GetSkillDetailByID(a.db, skillID); errors.Is(err, sql.ErrNoRows) {
			return nil, Errorf(CodeNotFound, "Skill %d not found", skillID)
		} else if err != nil {
			return nil, Errorf(CodeInternal, "reading Skill %d: %v", skillID, err)
		}
	}
	return t, nil
}

// executeTargetLinksLocked runs one coherent inspection under the held locks,
// validates all requested relations, mutates their links, persists the Target
// outcome, and returns one fresh inspection status.
func (a *App) executeTargetLinksLocked(ctx context.Context, t *state.Target, skillIDs []int64, create bool) (*DistributionStatus, error) {
	started := time.Now().UTC()
	ins, err := a.inspectTarget(ctx, t)
	if err != nil {
		return nil, err
	}
	switch ins.gate.State {
	case distribution.StateRedirected, distribution.StateInvalid:
		return nil, Errorf(CodeTargetConflict, "the Target cannot be modified: %s", ins.gate.Error)
	case distribution.StateMissing, distribution.StateOK:
	default:
		return nil, Errorf(CodeTargetConflict, "unknown Target gate state %q", ins.gate.State)
	}
	if ins.status.Stale {
		return nil, Errorf(CodeTargetConflict, "the Target observation is stale: %s", ins.status.InspectionError)
	}

	planBySkill := make(map[int64]planItem, len(ins.plan))
	for _, p := range ins.plan {
		planBySkill[p.skillID] = p
	}
	selected := make([]planItem, 0, len(skillIDs))
	for _, sid := range skillIDs {
		p, ok := planBySkill[sid]
		if !ok || (create && p.desired != distribution.DesiredPresent) {
			return nil, Errorf(CodeTargetConflict, "Skill %d is not assigned to Target %q", sid, t.Name)
		}
		if create {
			if err := precheckLinkOne(p); err != nil {
				return nil, err
			}
		}
		selected = append(selected, p)
	}

	for _, p := range selected {
		if create {
			if err := a.linkOne(t, p); err != nil {
				return nil, err
			}
		} else if p.desired == distribution.DesiredAbsent || p.observed != distribution.ObservedMissing {
			if result, msg := a.executeRemove(t, p); result == distribution.OutcomeFailed {
				return nil, Errorf(CodeInternal, "%s", msg)
			}
		}
	}

	completed := time.Now().UTC()
	if err := state.UpdateTargetOutcome(a.db, t.ID, distribution.ResultSucceeded, started, completed, ""); err != nil {
		return nil, Errorf(CodeInternal, "recording the distribution outcome of Target %d: %v", t.ID, err)
	}
	fresh, err := a.inspectTarget(ctx, t)
	if err != nil {
		return nil, err
	}
	if !fresh.status.Stale {
		fresh.status.LastResult = distribution.ResultSucceeded
		fresh.status.LastStartedAt = &started
		fresh.status.LastCompletedAt = &completed
		fresh.status.LastError = ""
	}
	return fresh.status, nil
}

func precheckLinkOne(p planItem) error {
	switch distribution.PlanItem(p.desired, p.observed, p.storeOK) {
	case distribution.OutcomeNoOp, distribution.OutcomeCreated:
		return nil
	case distribution.OutcomeBlockedConflict:
		return Errorf(CodeTargetConflict, "an entry already exists at the link path for %q", p.slug)
	case distribution.OutcomeBlockedBroken:
		return Errorf(CodeTargetConflict, "the link for %q cannot be created: %s", p.slug, p.storeError)
	default:
		return Errorf(CodeTargetConflict, "the link for %q cannot be created", p.slug)
	}
}

// linkOne creates one relation's Managed Link, mapping a blocked create to a
// Target conflict the caller can present.
func (a *App) linkOne(t *state.Target, p planItem) error {
	switch distribution.PlanItem(p.desired, p.observed, p.storeOK) {
	case distribution.OutcomeNoOp:
		return nil
	case distribution.OutcomeCreated:
		if result, msg := a.executeCreate(t, p); result != distribution.OutcomeCreated {
			return linkBlockedError(result, msg)
		}
		return nil
	default:
		return precheckLinkOne(p)
	}
}

// linkBlockedError maps a non-created create outcome to a client error.
func linkBlockedError(result, msg string) error {
	switch result {
	case distribution.OutcomeBlockedConflict, distribution.OutcomeBlockedBroken, distribution.OutcomeOwnershipLost:
		return Errorf(CodeTargetConflict, "%s", msg)
	default:
		return Errorf(CodeInternal, "%s", msg)
	}
}
