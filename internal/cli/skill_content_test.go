package cli

import (
	"encoding/json"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestSkillContentAndModelInvocationCLI(t *testing.T) {
	bm := initManager(t, filepath.Join(t.TempDir(), "store"))
	root := t.TempDir()
	writeCLISkill(t, root, "alpha")
	if out, err := runCmd(t, NewSourceAddCmd(bm), root, "--name", "local"); err != nil {
		t.Fatalf("source add: %v\n%s", err, out)
	}
	if out, err := runCmd(t, NewSkillImportCmd(bm), "--source", "local", "--all"); err != nil {
		t.Fatalf("skill import: %v\n%s", err, out)
	}

	// content human output
	out, err := runCmd(t, NewSkillContentCmd(bm), "alpha")
	if err != nil {
		t.Fatalf("skill content: %v\n%s", err, out)
	}
	for _, want := range []string{"Skill 1: alpha (SKILL.md)", "name: alpha", "# Body"} {
		if !strings.Contains(out, want) {
			t.Fatalf("content output missing %q:\n%s", want, out)
		}
	}

	// content --json wire contract
	out, err = runCmd(t, NewSkillContentCmd(bm), "alpha", "--json")
	if err != nil {
		t.Fatalf("skill content --json: %v\n%s", err, out)
	}
	m := rawCLIJSON(t, out)
	requireWireKeys(t, m, "skill_id", "slug", "path", "frontmatter", "body")
	if m["slug"] != "alpha" || m["path"] != "SKILL.md" {
		t.Fatalf("content json: %+v", m)
	}

	// model-invocation flag validation exits 2
	for _, args := range [][]string{
		{"alpha"},
		{"alpha", "--disable", "--enable"},
	} {
		if _, err := runCmd(t, NewSkillModelInvocationCmd(bm), args...); err == nil || ExitCode(err) != 2 {
			t.Fatalf("model-invocation %v: got %v, want exit 2", args, err)
		}
	}

	// disable model invocation (human)
	out, err = runCmd(t, NewSkillModelInvocationCmd(bm), "alpha", "--disable")
	if err != nil {
		t.Fatalf("model-invocation --disable: %v\n%s", err, out)
	}
	if !strings.Contains(out, `Skill "alpha" model invocation: disabled`) {
		t.Fatalf("disable output: %q", out)
	}

	// verify persisted in skill content --json
	out, err = runCmd(t, NewSkillContentCmd(bm), "alpha", "--json")
	if err != nil {
		t.Fatalf("content after disable: %v\n%s", err, out)
	}
	var content skillContentJSONView
	if err := json.Unmarshal([]byte(out), &content); err != nil {
		t.Fatalf("parse content: %v\n%s", err, out)
	}
	foundDisable := false
	for _, f := range content.Frontmatter {
		if f.Key == "disable-model-invocation" && f.Value == "true" {
			foundDisable = true
		}
	}
	if !foundDisable {
		t.Fatalf("frontmatter missing disable-model-invocation=true: %+v", content.Frontmatter)
	}

	// enable model invocation (--json)
	out, err = runCmd(t, NewSkillModelInvocationCmd(bm), "alpha", "--enable", "--json")
	if err != nil {
		t.Fatalf("model-invocation --enable --json: %v\n%s", err, out)
	}
	if err := json.Unmarshal([]byte(out), &content); err != nil {
		t.Fatalf("parse enable json: %v\n%s", err, out)
	}
	for _, f := range content.Frontmatter {
		if f.Key == "disable-model-invocation" {
			t.Fatalf("disable-model-invocation should be cleared: %+v", content.Frontmatter)
		}
	}
}

func TestCLIListTablesAndHelpText(t *testing.T) {
	home, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Setenv("HOME", home)
	bm := initManager(t, filepath.Join(t.TempDir(), "store"))

	// empty source list unified wording
	out, err := runCmd(t, NewSourceListCmd(bm))
	if err != nil {
		t.Fatal(err)
	}
	if strings.TrimSpace(out) != "No Sources." {
		t.Fatalf("empty source list: got %q, want %q", out, "No Sources.")
	}

	root := t.TempDir()
	writeCLISkill(t, root, "alpha")
	if _, err := runCmd(t, NewSourceAddCmd(bm), root, "--name", "local"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewSkillImportCmd(bm), "--source", "local", "--all"); err != nil {
		t.Fatal(err)
	}
	if _, err := runCmd(t, NewTargetAddCmd(bm), "--path", "~/skills", "--name", "mine"); err != nil {
		t.Fatal(err)
	}

	// source list table headers and footer
	out, err = runCmd(t, NewSourceListCmd(bm))
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"ID", "NAME", "KIND", "LOCATION", "SKILLS", "STATUS", "local", "1 Source(s)"} {
		if !strings.Contains(out, want) {
			t.Fatalf("source list missing %q:\n%s", want, out)
		}
	}

	// skill list table includes SYNC column
	out, err = runCmd(t, NewSkillListCmd(bm))
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"ID", "SLUG", "NAME", "SYNC", "BINDING", "in_sync", "1 Skill(s)"} {
		if !strings.Contains(out, want) {
			t.Fatalf("skill list missing %q:\n%s", want, out)
		}
	}

	// target list table includes LAST RESULT column ("never" before distribute)
	out, err = runCmd(t, NewTargetListCmd(bm))
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []string{"ID", "NAME", "ADAPTER", "SCOPE", "LAST RESULT", "PATH", "never", "1 Target(s)"} {
		if !strings.Contains(out, want) {
			t.Fatalf("target list missing %q:\n%s", want, out)
		}
	}

	// help text fixes
	keepHelp := NewSkillKeepStoreCmd(bm).Long
	if !strings.Contains(keepHelp, "conflict or source_changed") || strings.Contains(keepHelp, "store_changed") {
		t.Fatalf("keep-store help text inaccurate:\n%s", keepHelp)
	}
	syncHelp := NewSkillSyncCmd(bm).Long
	if !strings.Contains(syncHelp, "store_changed is skipped until accept-source") {
		t.Fatalf("sync help text inaccurate:\n%s", syncHelp)
	}
	addHelp := NewTargetAddCmd(bm).Long
	if !strings.Contains(addHelp, "skillctl target adapters") {
		t.Fatalf("target add help missing adapters hint:\n%s", addHelp)
	}

	// formatHumanTime uses UTC RFC3339 without sub-second nanoseconds
	ts := time.Date(2026, 12, 15, 8, 30, 45, 123456789, time.FixedZone("PST", -8*3600))
	if got := formatHumanTime(&ts); got != "2026-12-15T16:30:45Z" {
		t.Fatalf("formatHumanTime: got %q, want 2026-12-15T16:30:45Z", got)
	}
	if got := formatHumanTime(nil); got != "never" {
		t.Fatalf("formatHumanTime(nil): got %q, want never", got)
	}
}
