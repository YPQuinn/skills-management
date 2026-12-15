package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
	"skillctl/internal/source"
)

func NewSourceCheckCmd(bm *bootstrap.Manager) *cobra.Command {
	var all bool
	cmd := &cobra.Command{
		Use:   "check [<name-or-id> | --all]",
		Short: "Re-scan one or all Sources and replace their Inventory",
		Args:  singleOrAllArgs(&all),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			if all {
				return runSourceCheckAll(cmd, a)
			}
			id, err := a.ResolveSourceArg(args[0])
			if err != nil {
				return err
			}
			s, err := a.CheckSource(cmd.Context(), id)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, newSourceJSONView(s))
			}
			printSourceCheckHuman(cmd, s)
			return nil
		},
	}
	cmd.Flags().BoolVar(&all, "all", false, "re-scan every registered Source")
	bindJSONFlag(cmd)
	return cmd
}

func runSourceCheckAll(cmd *cobra.Command, a *app.App) error {
	list, err := a.ListSources()
	if err != nil {
		return err
	}
	views := make([]sourceJSONView, 0, len(list))
	checked := make([]*source.Source, 0, len(list))
	var unavailable int
	for _, item := range list {
		s, cerr := a.CheckSource(cmd.Context(), item.ID)
		if cerr != nil {
			s = &source.Source{
				ID:        item.ID,
				Name:      item.Name,
				Locator:   item.Locator,
				Available: false,
				LastError: cerr.Error(),
			}
		}
		if !s.Available {
			unavailable++
		}
		checked = append(checked, s)
		views = append(views, newSourceJSONView(s))
	}
	if isJSON(cmd) {
		if err := printJSON(cmd, map[string]any{"items": views, "total": len(views)}); err != nil {
			return err
		}
	} else if len(checked) == 0 {
		fmt.Fprintln(cmd.OutOrStdout(), "No Sources.")
	} else {
		for _, s := range checked {
			printSourceCheckHuman(cmd, s)
		}
		fmt.Fprintf(cmd.OutOrStdout(), "Checked %d Source(s) (%d available, %d unavailable)\n",
			len(checked), len(checked)-unavailable, unavailable)
	}
	if unavailable > 0 {
		return exitPartial("%d Source(s) unavailable or failed", unavailable)
	}
	return nil
}

func printSourceCheckHuman(cmd *cobra.Command, s *source.Source) {
	if !s.Available {
		fmt.Fprintf(cmd.OutOrStdout(), "Source %q is unavailable: %s\n", s.Name, s.LastError)
		fmt.Fprintln(cmd.OutOrStdout(), "The previous Inventory is retained but stale.")
		return
	}
	fmt.Fprintf(cmd.OutOrStdout(), "Source %q is available with %d Skill(s)\n", s.Name, len(s.Entries))
	if s.LastCommit != "" {
		fmt.Fprintf(cmd.OutOrStdout(), "Commit: %s\n", s.LastCommit)
	}
	if len(s.Issues) > 0 {
		fmt.Fprintf(cmd.OutOrStdout(), "%d invalid %s skipped\n", len(s.Issues), entryWord(len(s.Issues)))
	}
}
