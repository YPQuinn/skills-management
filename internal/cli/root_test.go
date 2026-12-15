package cli

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

func TestVersionFlag(t *testing.T) {
	cmd := newRootCmd(bootstrap.New(filepath.Join(t.TempDir(), "config.toml")))
	var out bytes.Buffer
	cmd.SetOut(&out)
	cmd.SetArgs([]string{"--version"})
	if err := cmd.Execute(); err != nil {
		t.Fatalf("--version: %v", err)
	}
	want := fmt.Sprintf("skillctl %s (%s)\n", version, gitCommit)
	if out.String() != want {
		t.Fatalf("--version output: got %q, want %q", out.String(), want)
	}
}

func TestStatusInvalidConfigFails(t *testing.T) {
	cfgPath := filepath.Join(t.TempDir(), ".skillctl", "config.toml")
	if err := os.MkdirAll(filepath.Dir(cfgPath), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(cfgPath, []byte("this is [not toml"), 0o644); err != nil {
		t.Fatal(err)
	}

	cmd := NewStatusCmd(bootstrap.New(cfgPath))
	cmd.SilenceErrors = true
	cmd.SilenceUsage = true
	var out bytes.Buffer
	cmd.SetOut(&out)
	cmd.SetErr(&out)
	err := cmd.Execute()
	var ae *app.Error
	if !errors.As(err, &ae) || ae.Code != app.CodeInvalidConfig {
		t.Fatalf("status on invalid config: got %v, want invalid_config", err)
	}
	if ExitCode(err) != 2 {
		t.Fatalf("exit code: got %d, want 2", ExitCode(err))
	}
	if out.String() != "" {
		t.Fatalf("status printed output on invalid config: %q", out.String())
	}
}

func TestStatusPrintsReadableStates(t *testing.T) {
	cmd := NewStatusCmd(bootstrap.New(filepath.Join(t.TempDir(), ".skillctl", "config.toml")))
	var out bytes.Buffer
	cmd.SetOut(&out)
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	if out.String() != "Status: uninitialized\n" {
		t.Fatalf("status output: got %q", out.String())
	}
}

func TestVersionAndStatusJSONAndRootPersistentFlag(t *testing.T) {
	bm := bootstrap.New(filepath.Join(t.TempDir(), ".skillctl", "config.toml"))

	// --version --json
	stdout, stderr, err := runRoot(t, bm, "--version", "--json")
	if err != nil {
		t.Fatalf("--version --json: %v\nstderr: %s", err, stderr)
	}
	var v versionJSON
	if err := json.Unmarshal([]byte(stdout), &v); err != nil {
		t.Fatalf("--version --json parse: %v\n%s", err, stdout)
	}
	if v.Version != version || v.Commit != gitCommit {
		t.Fatalf("--version --json value: %+v", v)
	}

	// persistent --json placed before subcommand
	stdout, stderr, err = runRoot(t, bm, "--json", "status")
	if err != nil {
		t.Fatalf("--json status: %v\nstderr: %s", err, stderr)
	}
	var st statusJSON
	if err := json.Unmarshal([]byte(stdout), &st); err != nil {
		t.Fatalf("status --json parse: %v\n%s", err, stdout)
	}
	if st.State != "uninitialized" || st.Message != "" {
		t.Fatalf("status --json: %+v", st)
	}

	// status --json on invalid config emits one JSON value with state+message and exits 2
	cfgPath := filepath.Join(t.TempDir(), ".skillctl", "config.toml")
	if err := os.MkdirAll(filepath.Dir(cfgPath), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(cfgPath, []byte("this is [not toml"), 0o644); err != nil {
		t.Fatal(err)
	}
	stdout, _, err = runRoot(t, bootstrap.New(cfgPath), "status", "--json")
	if err == nil || ExitCode(err) != 2 {
		t.Fatalf("status --json invalid config: err=%v exit=%d", err, ExitCode(err))
	}
	if jerr := json.Unmarshal([]byte(stdout), &st); jerr != nil {
		t.Fatalf("status --json invalid config stdout must be one JSON value: %v\n%s", jerr, stdout)
	}
	if st.State != "invalid" || st.Message == "" {
		t.Fatalf("status --json invalid config value: %+v", st)
	}

	// noArgs distinguishes root vs subcommand errors
	_, stderr, err = runRoot(t, bm, "bogus")
	if err == nil || ExitCode(err) != 2 || !strings.Contains(stderr, `unknown command "bogus" for "skillctl"`) {
		t.Fatalf("root bogus: err=%v stderr=%q", err, stderr)
	}
	_, stderr, err = runRoot(t, bm, "status", "extra")
	if err == nil || ExitCode(err) != 2 || !strings.Contains(stderr, "accepts 0 arg(s), received 1") {
		t.Fatalf("subcommand extra arg: err=%v stderr=%q", err, stderr)
	}
}

func TestConfirmPromptWritesToStderrAndCancelCode(t *testing.T) {
	devNull, err := os.Open(os.DevNull)
	if err != nil {
		t.Fatal(err)
	}
	defer devNull.Close()

	cmd := newRootCmd(bootstrap.New(filepath.Join(t.TempDir(), "config.toml")))
	var outBuf, errBuf bytes.Buffer
	cmd.SetIn(devNull)
	cmd.SetOut(&outBuf)
	cmd.SetErr(&errBuf)

	err = confirmOrYes(cmd, false, "Delete Demo?")
	var ae *app.Error
	if !errors.As(err, &ae) || ae.Code != app.CodeCancelled {
		t.Fatalf("cancel error: got %v, want CodeCancelled", err)
	}
	if ExitCode(err) != 1 {
		t.Fatalf("cancel exit code: got %d, want 1", ExitCode(err))
	}
	if outBuf.Len() != 0 {
		t.Fatalf("prompt must not be written to stdout: %q", outBuf.String())
	}
	if !strings.Contains(errBuf.String(), "Delete Demo? [y/N] ") {
		t.Fatalf("prompt must be written to stderr: %q", errBuf.String())
	}
}
