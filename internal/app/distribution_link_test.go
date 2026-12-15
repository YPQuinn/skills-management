package app

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"

	"skillctl/internal/distribution"
	"skillctl/internal/source"
	"skillctl/internal/sync"
)

// TestLinkAndUnlinkTargetSkill locks the single-Skill link lifecycle:
// linking one desired Skill creates just its Managed Link (and the
// container), a second link is an idempotent no-op, unlinking removes only
// that link while keeping the Assignment, and a second unlink is a no-op.
func TestLinkAndUnlinkTargetSkill(t *testing.T) {
	t.Parallel()
	a := newTestApp(t)
	ids := importAllSkills(t, a, "alpha", "beta")
	tv := registerCustomTarget(t, a)
	assignSkill(t, a, tv.ID, ids["alpha"])
	assignSkill(t, a, tv.ID, ids["beta"])

	st, err := a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]})
	if err != nil {
		t.Fatal(err)
	}
	alpha := itemBySlug(t, st, "alpha")
	if alpha.Observed != distribution.ObservedLinked || !alpha.Managed {
		t.Fatalf("alpha not linked: %+v", alpha)
	}
	if beta := itemBySlug(t, st, "beta"); beta.Observed != distribution.ObservedMissing {
		t.Fatalf("beta must stay unlinked: %+v", beta)
	}
	if _, err := os.Stat(filepath.Join(tv.Path, "alpha", "SKILL.md")); err != nil {
		t.Fatalf("link does not resolve into the Store Skill: %v", err)
	}

	// Linking again is a no-op that keeps the link.
	st, err = a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]})
	if err != nil {
		t.Fatal(err)
	}
	if itemBySlug(t, st, "alpha").Observed != distribution.ObservedLinked {
		t.Fatal("re-link must remain linked")
	}

	// Unlinking removes the link but leaves the Assignment (still desired).
	st, err = a.UnlinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]})
	if err != nil {
		t.Fatal(err)
	}
	alpha = itemBySlug(t, st, "alpha")
	if alpha.Desired != distribution.DesiredPresent || alpha.Observed != distribution.ObservedMissing {
		t.Fatalf("alpha must be desired but unlinked: %+v", alpha)
	}
	if _, err := os.Lstat(filepath.Join(tv.Path, "alpha")); !os.IsNotExist(err) {
		t.Fatal("the unlinked link must be gone")
	}

	// Unlinking again is a no-op.
	if _, err := a.UnlinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]}); err != nil {
		t.Fatal(err)
	}

	// A later distribution recreates it, proving the Assignment survived.
	if _, err := a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]}); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(tv.Path, "alpha", "SKILL.md")); err != nil {
		t.Fatalf("re-link failed: %v", err)
	}
}

// TestLinkNonDesiredSkillConflicts proves a Skill that is not assigned to
// the Target cannot be linked.
func TestLinkNonDesiredSkillConflicts(t *testing.T) {
	t.Parallel()
	a := newTestApp(t)
	ids := importAllSkills(t, a, "alpha", "beta")
	tv := registerCustomTarget(t, a)
	assignSkill(t, a, tv.ID, ids["alpha"])

	_, err := a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["beta"]})
	if err == nil || err.(*Error).Code != CodeTargetConflict {
		t.Fatalf("want CodeTargetConflict, got %v", err)
	}
}

// TestLinkConflictOnForeignEntry proves an existing foreign entry at the
// link path blocks the link with a conflict rather than overwriting it.
func TestLinkConflictOnForeignEntry(t *testing.T) {
	t.Parallel()
	a := newTestApp(t)
	ids := importAllSkills(t, a, "alpha")
	tv := registerCustomTarget(t, a)
	assignSkill(t, a, tv.ID, ids["alpha"])

	if err := os.MkdirAll(tv.Path, 0o755); err != nil {
		t.Fatal(err)
	}
	foreign := filepath.Join(tv.Path, "alpha")
	if err := os.WriteFile(foreign, []byte("not ours"), 0o644); err != nil {
		t.Fatal(err)
	}

	_, err := a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"]})
	if err == nil || err.(*Error).Code != CodeTargetConflict {
		t.Fatalf("want CodeTargetConflict, got %v", err)
	}
	if data, rerr := os.ReadFile(foreign); rerr != nil || string(data) != "not ours" {
		t.Fatalf("foreign entry must be preserved: %q, %v", data, rerr)
	}
}

func itemBySlug(t *testing.T, st *DistributionStatus, slug string) DistributionItemView {
	t.Helper()
	for _, it := range st.Items {
		if it.Slug == slug {
			return it
		}
	}
	t.Fatalf("no item for slug %q in %+v", slug, st.Items)
	return DistributionItemView{}
}

func TestLinkUnlinkBatchOrphanAndOutcome(t *testing.T) {
	t.Parallel()
	a := newTestApp(t)
	ids := importAllSkills(t, a, "alpha", "beta")
	tv := registerCustomTarget(t, a)
	tv, err := a.AssignTargetBatch(tv.ID, "skill", []int64{ids["alpha"], ids["beta"]})
	if err != nil {
		t.Fatal(err)
	}
	if len(tv.DirectSkills) != 2 {
		t.Fatalf("expected 2 direct skills, got %d", len(tv.DirectSkills))
	}

	st, err := a.LinkTargetSkills(context.Background(), tv.ID, []int64{ids["alpha"], ids["beta"]})
	if err != nil {
		t.Fatal(err)
	}
	if st.LastResult != distribution.ResultSucceeded {
		t.Fatalf("link status last_result: %q", st.LastResult)
	}
	// ListTargets persists last_result while ShowTarget keeps Target.LastResult empty.
	list, err := a.ListTargets()
	if err != nil || len(list) != 1 || list[0].LastResult != distribution.ResultSucceeded {
		t.Fatalf("list targets last_result: %+v, %v", list, err)
	}
	shown, err := a.ShowTarget(tv.ID)
	if err != nil || shown.Target.LastResult != "" || shown.Distribution.LastResult != distribution.ResultSucceeded {
		t.Fatalf("show target last_result: %+v, %v", shown, err)
	}

	// Unassign beta leaving an orphan Managed Link, then unlink it.
	if _, err := a.UnassignTarget(tv.ID, "skill", ids["beta"]); err != nil {
		t.Fatal(err)
	}
	st, err = a.UnlinkTargetSkills(context.Background(), tv.ID, []int64{ids["beta"]})
	if err != nil {
		t.Fatalf("unlink orphan: %v", err)
	}
	if _, err := os.Lstat(filepath.Join(tv.Path, "beta")); !os.IsNotExist(err) {
		t.Fatal("orphan symlink must be removed")
	}
	if len(st.Items) != 1 || st.Items[0].Slug != "alpha" {
		t.Fatalf("remaining items after orphan unlink: %+v", st.Items)
	}
}

func TestSyncActionsFor(t *testing.T) {
	t.Parallel()
	bound := &SourceBinding{SourceID: 1, SourceName: "s", RelativeDir: "skills/a"}
	cases := []struct {
		name  string
		skill Skill
		want  []string
	}{
		{"unbound", Skill{SyncStatus: string(sync.StatusUnbound), HasPreviousSnapshot: true}, []string{"check"}},
		{"in_sync", Skill{Binding: bound, SyncStatus: string(sync.StatusInSync)}, []string{"check", "sync"}},
		{"in_sync_snap", Skill{Binding: bound, SyncStatus: string(sync.StatusInSync), HasPreviousSnapshot: true}, []string{"check", "sync", "rollback"}},
		{"source_changed", Skill{Binding: bound, SyncStatus: string(sync.StatusSourceChanged)}, []string{"check", "sync", "keep_store", "accept_source"}},
		{"store_changed", Skill{Binding: bound, SyncStatus: string(sync.StatusStoreChanged)}, []string{"check", "sync", "accept_source"}},
		{"store_missing", Skill{Binding: bound, SyncStatus: string(sync.StatusStoreMissing)}, []string{"check", "sync", "accept_source"}},
		{"store_invalid", Skill{Binding: bound, SyncStatus: string(sync.StatusStoreInvalid)}, []string{"check", "sync", "accept_source"}},
		{"conflict", Skill{Binding: bound, SyncStatus: string(sync.StatusConflict)}, []string{"check", "keep_store", "accept_source"}},
		{"conflict_snap", Skill{Binding: bound, SyncStatus: string(sync.StatusConflict), HasPreviousSnapshot: true}, []string{"check", "keep_store", "accept_source", "rollback"}},
		{"source_missing", Skill{Binding: bound, SyncStatus: string(sync.StatusSourceMissing), HasPreviousSnapshot: true}, []string{"check", "sync", "rollback"}},
	}
	for _, tc := range cases {
		if got := SyncActionsFor(tc.skill); !reflect.DeepEqual(got, tc.want) {
			t.Errorf("%s: got %v, want %v", tc.name, got, tc.want)
		}
	}
}

func TestNilTimestampsOmittedInJSON(t *testing.T) {
	t.Parallel()
	b, err := json.Marshal(DistributionStatus{TargetID: 1, Name: "t", Path: "/tmp/t"})
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(b), "inspected_at") || strings.Contains(string(b), "last_started_at") || strings.Contains(string(b), "last_completed_at") {
		t.Fatalf("nil DistributionStatus timestamps must be omitted: %s", b)
	}
	sb, err := json.Marshal(source.Summary{ID: 1, Name: "s"})
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(sb), "last_checked_at") || strings.Contains(string(sb), "last_check_started_at") || strings.Contains(string(sb), "last_successful_check_at") {
		t.Fatalf("nil source.Summary timestamps must be omitted: %s", sb)
	}
}
