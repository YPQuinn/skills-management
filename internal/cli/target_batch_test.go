package cli

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"skillctl/internal/app"
)

func TestTargetAdaptersAndLinkUnlinkCLI(t *testing.T) {
	home, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Setenv("HOME", home)
	bm := initManager(t, filepath.Join(t.TempDir(), "store"))

	// target adapters human table
	out, err := runCmd(t, NewTargetAdaptersCmd())
	if err != nil {
		t.Fatalf("target adapters: %v\n%s", err, out)
	}
	for _, want := range []string{"KEY", "NAME", "STATUS", "claude-code", "Target Adapter(s)"} {
		if !strings.Contains(out, want) {
			t.Fatalf("adapters output missing %q:\n%s", want, out)
		}
	}

	// target adapters --json
	out, err = runCmd(t, NewTargetAdaptersCmd(), "--json")
	if err != nil {
		t.Fatalf("target adapters --json: %v\n%s", err, out)
	}
	var adaptersEnv struct {
		Items []adapterJSONView `json:"items"`
		Total int               `json:"total"`
	}
	if err := json.Unmarshal([]byte(out), &adaptersEnv); err != nil {
		t.Fatalf("adapters json: %v\n%s", err, out)
	}
	if adaptersEnv.Total == 0 || len(adaptersEnv.Items) != adaptersEnv.Total {
		t.Fatalf("adapters json count: %+v", adaptersEnv)
	}

	// setup skills, target, multi-assign, link, unlink
	root := t.TempDir()
	writeCLISkill(t, root, "alpha")
	writeCLISkill(t, root, "beta")
	if _, err := runCmd(t, NewSourceAddCmd(bm), root, "--name", "local"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSkillImportCmd(bm), "--source", "local", "--all"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetAddCmd(bm), "--path", "~/skills", "--name", "mine"); err != nil {
		t.Fatal(err)
	}

	// repeatable --skill assign (batch)
	out, err = runCmd(t, NewTargetAssignCmd(bm), "mine", "--skill", "alpha", "--skill", "beta", "--json")
	if err != nil {
		t.Fatalf("batch assign: %v\n%s", err, out)
	}
	var tv app.TargetView
	if err := json.Unmarshal([]byte(out), &tv); err != nil {
		t.Fatalf("batch assign json: %v\n%s", err, out)
	}
	if len(tv.DesiredSkills) != 2 {
		t.Fatalf("batch assign desired skills: %+v", tv.DesiredSkills)
	}

	// target link arity validation
	if _, err := runCmd(t, NewTargetLinkCmd(bm), "mine"); err == nil || ExitCode(err) != 2 {
		t.Fatalf("link without skills must exit 2: %v", err)
	}

	// target link multiple skills
	out, err = runCmd(t, NewTargetLinkCmd(bm), "mine", "alpha", "beta", "--json")
	if err != nil {
		t.Fatalf("target link: %v\n%s", err, out)
	}
	var st app.DistributionStatus
	if err := json.Unmarshal([]byte(out), &st); err != nil {
		t.Fatalf("link json: %v\n%s", err, out)
	}
	if len(st.Items) != 2 || st.Items[0].Observed != "linked" || st.Items[1].Observed != "linked" {
		t.Fatalf("link status: %+v", st.Items)
	}

	// target unlink multiple skills (human output)
	out, err = runCmd(t, NewTargetUnlinkCmd(bm), "mine", "alpha", "beta")
	if err != nil {
		t.Fatalf("target unlink: %v\n%s", err, out)
	}
	if !strings.Contains(out, "alpha: present + missing") || !strings.Contains(out, "beta: present + missing") {
		t.Fatalf("unlink output:\n%s", out)
	}

	// repeatable --skill unassign fails atomically if any subject is not assigned
	writeCLISkill(t, root, "gamma")
	if _, err := runCmd(t, NewSourceCheckCmd(bm), "local"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSkillImportCmd(bm), "--source", "local", "--path", "skills/gamma"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetUnassignCmd(bm), "mine", "--skill", "alpha", "--skill", "gamma"); err == nil {
		t.Fatal("unassigning an unassigned skill must fail")
	}
	// alpha must remain assigned because the batch failed before deleting anything
	showOut, err := runCmd(t, NewTargetShowCmd(bm), "mine", "--json")
	if err != nil {
		t.Fatal(err)
	}
	var afterFailed app.TargetView
	if err := json.Unmarshal([]byte(showOut), &afterFailed); err != nil {
		t.Fatal(err)
	}
	if len(afterFailed.DirectSkills) != 2 {
		t.Fatalf("failed batch unassign must leave existing assignments intact: %+v", afterFailed.DirectSkills)
	}

	// repeatable --skill unassign (batch)
	out, err = runCmd(t, NewTargetUnassignCmd(bm), "mine", "--skill", "alpha", "--skill", "beta")
	if err != nil {
		t.Fatalf("batch unassign: %v\n%s", err, out)
	}
	if !strings.Contains(out, "Removed 2 skill Assignment(s)") {
		t.Fatalf("batch unassign output: %q", out)
	}
}

func TestBatchAllCommands(t *testing.T) {
	home, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Setenv("HOME", home)
	store := filepath.Join(t.TempDir(), "store")
	bm := initManager(t, store)

	// mutual exclusion checks (exit 2)
	badArgs := []struct {
		name string
		run  func() error
	}{
		{"source check both", func() error { _, err := runCmd(t, NewSourceCheckCmd(bm), "a", "--all"); return err }},
		{"source check none", func() error { _, err := runCmd(t, NewSourceCheckCmd(bm)); return err }},
		{"source sync both", func() error { _, err := runCmd(t, NewSourceSyncCmd(bm), "a", "--all"); return err }},
		{"source sync none", func() error { _, err := runCmd(t, NewSourceSyncCmd(bm)); return err }},
		{"target status both", func() error { _, err := runCmd(t, NewTargetStatusCmd(bm), "a", "--all"); return err }},
		{"target status none", func() error { _, err := runCmd(t, NewTargetStatusCmd(bm)); return err }},
		{"target distribute both", func() error { _, err := runCmd(t, NewTargetDistributeCmd(bm), "a", "--all"); return err }},
		{"target distribute none", func() error { _, err := runCmd(t, NewTargetDistributeCmd(bm)); return err }},
	}
	for _, c := range badArgs {
		if err := c.run(); err == nil || ExitCode(err) != 2 {
			t.Errorf("%s: got %v, want exit 2", c.name, err)
		}
	}

	// Setup 2 sources and 2 targets
	rootA := t.TempDir()
	writeCLISkill(t, rootA, "alpha")
	rootB := t.TempDir()
	writeCLISkill(t, rootB, "beta")
	if _, err := runCmd(t, NewSourceAddCmd(bm), rootA, "--name", "src-a"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSourceAddCmd(bm), rootB, "--name", "src-b"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSkillImportCmd(bm), "--source", "src-a", "--all"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSkillImportCmd(bm), "--source", "src-b", "--all"); err != nil {
		t.Fatal(err)
	}

	// source check --all --json (all available -> exit 0)
	out, err := runCmd(t, NewSourceCheckCmd(bm), "--all", "--json")
	if err != nil {
		t.Fatalf("source check --all: %v\n%s", err, out)
	}
	var checkEnv struct {
		Items []sourceJSONView `json:"items"`
		Total int              `json:"total"`
	}
	if err := json.Unmarshal([]byte(out), &checkEnv); err != nil || checkEnv.Total != 2 {
		t.Fatalf("source check --all json: %v %+v\n%s", err, checkEnv, out)
	}

	// source sync --all --json (with conflict in src-b -> partial exit 1)
	if err := os.WriteFile(filepath.Join(rootB, "skills", "beta", "up.txt"), []byte("up\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(store, "beta", "local.txt"), []byte("local\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	out, err = runCmd(t, silentCmd(NewSourceSyncCmd(bm)), "--all", "--json")
	var pf partialFailure
	if err == nil || !errors.As(err, &pf) || ExitCode(err) != 1 {
		t.Fatalf("source sync --all with conflict must exit 1: %v\n%s", err, out)
	}
	var syncAllEnv struct {
		Items []sourceSyncAllItemJSON `json:"items"`
		Total int                     `json:"total"`
	}
	if jerr := json.Unmarshal([]byte(out), &syncAllEnv); jerr != nil || syncAllEnv.Total != 2 {
		t.Fatalf("source sync --all json: %v %+v\n%s", jerr, syncAllEnv, out)
	}

	// source check --all when one source becomes unavailable -> partial exit 1
	if err := os.Rename(rootB, rootB+"-moved"); err != nil {
		t.Fatal(err)
	}
	out, err = runCmd(t, silentCmd(NewSourceCheckCmd(bm)), "--all", "--json")
	if err == nil || !errors.As(err, &pf) || ExitCode(err) != 1 {
		t.Fatalf("source check --all with unavailable must exit 1: %v\n%s", err, out)
	}
	if jerr := json.Unmarshal([]byte(out), &checkEnv); jerr != nil || checkEnv.Total != 2 {
		t.Fatalf("source check --all partial json: %v\n%s", jerr, out)
	}

	// target status --all & target distribute --all
	if _, err := runCmd(t, NewTargetAddCmd(bm), "--path", "~/t1", "--name", "t1"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetAddCmd(bm), "--path", "~/t2", "--name", "t2"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetAssignCmd(bm), "t1", "--skill", "alpha"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetAssignCmd(bm), "t2", "--skill", "alpha"); err != nil {
		t.Fatal(err)
	}

	out, err = runCmd(t, NewTargetStatusCmd(bm), "--all", "--refresh", "--json")
	if err != nil {
		t.Fatalf("target status --all: %v\n%s", err, out)
	}
	var statusEnv struct {
		Items []*app.DistributionStatus `json:"items"`
		Total int                       `json:"total"`
	}
	if err := json.Unmarshal([]byte(out), &statusEnv); err != nil || statusEnv.Total != 2 {
		t.Fatalf("target status --all json: %v %+v\n%s", err, statusEnv, out)
	}

	// block t2 with a conflicting regular file so distribute --all exits 1 partially
	if err := os.MkdirAll(filepath.Join(home, "t2"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(home, "t2", "alpha"), []byte("conflict"), 0o644); err != nil {
		t.Fatal(err)
	}
	out, err = runCmd(t, silentCmd(NewTargetDistributeCmd(bm)), "--all", "--json")
	if err == nil || !errors.As(err, &pf) || ExitCode(err) != 1 {
		t.Fatalf("target distribute --all with conflict must exit 1: %v\n%s", err, out)
	}
	var distEnv struct {
		Items []*app.DistributionResult `json:"items"`
		Total int                       `json:"total"`
	}
	if jerr := json.Unmarshal([]byte(out), &distEnv); jerr != nil || distEnv.Total != 2 {
		t.Fatalf("target distribute --all json: %v %+v\n%s", jerr, distEnv, out)
	}
	// t1 succeeded while t2 was blocked
	if distEnv.Items[0].Outcome != "succeeded" || distEnv.Items[1].Outcome != "blocked" {
		t.Fatalf("unexpected outcomes: t1=%s t2=%s", distEnv.Items[0].Outcome, distEnv.Items[1].Outcome)
	}
}
