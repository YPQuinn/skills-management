package cli

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
)

// partialFailure marks a command that already printed its complete result
// on stdout (human or --json) and only needs its exit code: a
// synchronization batch with skipped, blocked, or failed items, a
// single-skill action whose use case was blocked, or a --json status report
// for an invalid configuration. It is never printed, because a second report
// would corrupt the single-JSON-value stdout contract (decision 09).
type partialFailure struct {
	msg   string
	cause error
}

func (p partialFailure) Error() string { return p.msg }

func (p partialFailure) Unwrap() error { return p.cause }

// exitPartial returns a partial-failure sentinel for one use case that was
// blocked, partial, or failed but already reported its complete result.
func exitPartial(format string, args ...any) partialFailure {
	return partialFailure{msg: fmt.Sprintf(format, args...)}
}

// jsonErrorResult is the CLI --json failure shape: the same error envelope
// the REST boundary uses, without the HTTP layer.
type jsonErrorResult struct {
	Error jsonErrorBody `json:"error"`
}

type jsonErrorBody struct {
	Code    string         `json:"code"`
	Message string         `json:"message"`
	Details map[string]any `json:"details"`
}

// printJSONError writes exactly one JSON error value to w. An untyped error
// maps to the stable internal code; details always encodes as an empty
// object so the shape never varies.
func printJSONError(w io.Writer, err error) error {
	body := jsonErrorBody{Code: app.CodeInternal, Message: err.Error(), Details: map[string]any{}}
	var ae *app.Error
	if errors.As(err, &ae) {
		body.Code = ae.Code
		body.Message = ae.Message
	}
	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	return enc.Encode(jsonErrorResult{Error: body})
}

// ExitCode maps an Execute error onto the stable exit codes: 2 for argument
// or configuration validation, 1 for blocked or failed use cases.
func ExitCode(err error) int {
	var ae *app.Error
	if errors.As(err, &ae) {
		switch ae.Code {
		case app.CodeInvalidArgument, app.CodeInvalidConfig:
			return 2
		}
	}
	return 1
}

// noArgs rejects positional arguments as argument-validation errors.
func noArgs(cmd *cobra.Command, args []string) error {
	if len(args) > 0 {
		if cmd == cmd.Root() {
			return app.Errorf(app.CodeInvalidArgument, "unknown command %q for %q", args[0], cmd.Name())
		}
		return app.Errorf(app.CodeInvalidArgument, "accepts 0 arg(s), received %d", len(args))
	}
	return nil
}

// exactArgs requires exactly n positional arguments as argument-validation
// errors.
func exactArgs(n int) cobra.PositionalArgs {
	return func(cmd *cobra.Command, args []string) error {
		if len(args) != n {
			return app.Errorf(app.CodeInvalidArgument, "accepts %d arg(s), received %d", n, len(args))
		}
		return nil
	}
}

// minArgs requires at least n positional arguments as argument-validation
// errors.
func minArgs(n int) cobra.PositionalArgs {
	return func(cmd *cobra.Command, args []string) error {
		if len(args) < n {
			return app.Errorf(app.CodeInvalidArgument, "accepts at least %d arg(s), received %d", n, len(args))
		}
		return nil
	}
}
