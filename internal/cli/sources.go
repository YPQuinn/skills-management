package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/bootstrap"
	"skillctl/internal/source"
)

// NewSourceCmd builds the noun-first `skillctl source` command group.
func NewSourceCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "source",
		Short: "Manage upstream Sources",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			return cmd.Help()
		},
	}
	cmd.AddCommand(
		NewSourceAddCmd(bm),
		NewSourceListCmd(bm),
		NewSourceShowCmd(bm),
		NewSourceRenameCmd(bm),
		NewSourceCheckCmd(bm),
		NewSourceSyncCmd(bm),
		NewSourceDeleteCmd(bm),
	)
	return cmd
}

func NewSourceAddCmd(bm *bootstrap.Manager) *cobra.Command {
	var kind, name, ref, subpath string
	cmd := &cobra.Command{
		Use:   "add <location>",
		Short: "Register an upstream Source and scan its Inventory",
		Long: `Register an upstream Source and scan its Inventory. The Source is
reached and scanned during registration but nothing is imported; import is a
separate explicit step.

A Local Source is a directory path (absolute, or relative to the current
directory). A Git Source is an HTTPS/SSH URL, or GitHub owner/repo shorthand.
Omitted --kind is inferred: URLs and owner/repo shorthand are Git, existing
directories are Local. --ref and --subpath apply only to Git Sources.`,
		Args: exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			created, err := a.AddSource(cmd.Context(), source.AddInput{
				Kind:     source.Kind(kind),
				Location: args[0],
				Ref:      ref,
				Subpath:  subpath,
				Name:     name,
			})
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, newSourceJSONView(created))
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Registered Source %q (%s) with %d Skill(s)\n",
				created.Name, created.Location, len(created.Entries))
			if len(created.Issues) > 0 {
				fmt.Fprintf(cmd.OutOrStdout(), "%d invalid %s skipped\n", len(created.Issues), entryWord(len(created.Issues)))
			}
			return nil
		},
	}
	cmd.Flags().StringVar(&kind, "kind", "", "Source kind: local or git (inferred when omitted)")
	cmd.Flags().StringVar(&name, "name", "", "display name (defaults to the location base name)")
	cmd.Flags().StringVar(&ref, "ref", "", "Git branch, tag, or pinned commit SHA (default branch when omitted)")
	cmd.Flags().StringVar(&subpath, "subpath", "", "Git only: directory below the repository root to scan")
	bindJSONFlag(cmd)
	return cmd
}

func NewSourceListCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List registered Sources",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			items, err := a.ListSources()
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				if items == nil {
					items = []source.Summary{}
				}
				return printJSON(cmd, map[string]any{"items": items, "total": len(items)})
			}
			if len(items) == 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "No Sources.")
				return nil
			}
			rows := make([][]string, 0, len(items))
			for _, s := range items {
				state := "available"
				if !s.Available {
					state = "unavailable"
				}
				rows = append(rows, []string{
					fmt.Sprint(s.ID), s.Name, string(s.Kind), s.Location,
					fmt.Sprintf("%d Skill(s)", s.EntryCount), state,
				})
			}
			if err := printTable(cmd.OutOrStdout(), []string{"ID", "NAME", "KIND", "LOCATION", "SKILLS", "STATUS"}, rows); err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "%d Source(s)\n", len(items))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewSourceShowCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "show <name-or-id>",
		Short: "Show one Source and its Inventory",
		Args:  exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveSourceArg(args[0])
			if err != nil {
				return err
			}
			s, err := a.ShowSource(id)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, newSourceJSONView(s))
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Source %d: %s\n", s.ID, s.Name)
			fmt.Fprintf(cmd.OutOrStdout(), "Kind: %s\nLocation: %s\n", s.Kind, s.Location)
			if s.Ref != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Ref: %s\n", s.Ref)
			}
			if s.Subpath != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Subpath: %s\n", s.Subpath)
			}
			if s.LastCommit != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Commit: %s\n", s.LastCommit)
			}
			if !s.Available {
				fmt.Fprintf(cmd.OutOrStdout(), "Status: unavailable (%s)\n", s.LastError)
				fmt.Fprintln(cmd.OutOrStdout(), "Inventory is stale; the last successful check was",
					formatHumanTime(s.LastSuccessfulCheckAt))
			} else {
				fmt.Fprintln(cmd.OutOrStdout(), "Status: available")
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Last checked: %s\n", formatHumanTime(s.LastCheckedAt))
			if s.LastCheckResult != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Check result: %s\n", s.LastCheckResult)
			}
			if s.LastInventoryDigest != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Inventory digest: %s\n", s.LastInventoryDigest)
			}
			for _, e := range s.Entries {
				fmt.Fprintf(cmd.OutOrStdout(), "Skill: %s\t%s\t%s\n", e.RelativeDir, e.Name, e.Description)
			}
			for _, i := range s.Issues {
				fmt.Fprintf(cmd.OutOrStdout(), "Invalid: %s\t%s\n", i.RelativeDir, i.Reason)
			}
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewSourceRenameCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "rename <name-or-id> <new-name>",
		Short: "Rename a Source",
		Args:  exactArgs(2),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveSourceArg(args[0])
			if err != nil {
				return err
			}
			jsonOut := isJSON(cmd)
			var oldName string
			if !jsonOut {
				old, err := a.ShowSource(id)
				if err != nil {
					return err
				}
				oldName = old.Name
			}
			s, err := a.RenameSource(id, args[1])
			if err != nil {
				return err
			}
			if jsonOut {
				return printJSON(cmd, newSourceJSONView(s))
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Renamed Source %q to %q\n", oldName, s.Name)
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

// sourceJSONView is the CLI --json detail shape: the Source fields plus the
// derived list-style fields, matching the REST detail resource. Empty
// collections encode as [] rather than null.
type sourceJSONView struct {
	source.Source
	Stale      bool `json:"stale"`
	EntryCount int  `json:"entry_count"`
}

func newSourceJSONView(s *source.Source) sourceJSONView {
	v := sourceJSONView{Source: *s, Stale: !s.Available, EntryCount: len(s.Entries)}
	if v.Entries == nil {
		v.Entries = []source.Entry{}
	}
	if v.Issues == nil {
		v.Issues = []source.Issue{}
	}
	return v
}
