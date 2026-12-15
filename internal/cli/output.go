package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"text/tabwriter"
	"time"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
)

// bindJSONFlag registers a local --json flag on a leaf command so tests and
// standalone invocations work without mounting under newRootCmd while still
// coordinating with the root persistent --json flag.
func bindJSONFlag(cmd *cobra.Command) {
	if cmd.Flags().Lookup("json") == nil {
		cmd.Flags().Bool("json", false, "print one JSON value on stdout")
	}
}

// isJSON reports whether --json was enabled on cmd or any ancestor command.
// The nearest explicitly set flag wins so --json=false overrides an inherited
// --json=true.
func isJSON(cmd *cobra.Command) bool {
	for c := cmd; c != nil; c = c.Parent() {
		if f := c.Flags().Lookup("json"); f != nil && f.Changed {
			v, err := c.Flags().GetBool("json")
			return err == nil && v
		}
		if f := c.PersistentFlags().Lookup("json"); f != nil && f.Changed {
			v, err := c.PersistentFlags().GetBool("json")
			return err == nil && v
		}
	}
	return false
}

// printJSON writes exactly one JSON value to the command stdout.
func printJSON(cmd *cobra.Command, v any) error {
	enc := json.NewEncoder(cmd.OutOrStdout())
	enc.SetIndent("", "  ")
	return enc.Encode(v)
}

// printTable writes an aligned table with an optional header row to w.
func printTable(w io.Writer, headers []string, rows [][]string) error {
	tw := tabwriter.NewWriter(w, 0, 4, 2, ' ', 0)
	if len(headers) > 0 {
		fmt.Fprintln(tw, strings.Join(headers, "\t"))
	}
	for _, row := range rows {
		fmt.Fprintln(tw, strings.Join(row, "\t"))
	}
	return tw.Flush()
}

// formatHumanTime formats a timestamp in UTC RFC3339 without sub-second noise.
func formatHumanTime(t *time.Time) string {
	if t == nil {
		return "never"
	}
	return t.UTC().Format(time.RFC3339)
}

func entryWord(n int) string {
	if n == 1 {
		return "entry"
	}
	return "entries"
}

// singleOrAllArgs enforces the mutually exclusive `<name-or-id> | --all`
// contract: neither both nor neither may be given.
func singleOrAllArgs(all *bool) cobra.PositionalArgs {
	return func(cmd *cobra.Command, args []string) error {
		if *all {
			if len(args) > 0 {
				return app.Errorf(app.CodeInvalidArgument, "cannot combine a positional argument with --all")
			}
			return nil
		}
		if len(args) == 0 {
			return app.Errorf(app.CodeInvalidArgument, "provide a name or id, or pass --all")
		}
		if len(args) > 1 {
			return app.Errorf(app.CodeInvalidArgument, "accepts 1 arg(s), received %d", len(args))
		}
		return nil
	}
}
