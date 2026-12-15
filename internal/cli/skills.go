package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

// NewSkillCmd builds the noun-first `skillctl skill` command group.
func NewSkillCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "skill",
		Short: "Manage Skills in the Store",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			return cmd.Help()
		},
	}
	cmd.AddCommand(
		NewSkillListCmd(bm),
		NewSkillShowCmd(bm),
		NewSkillContentCmd(bm),
		NewSkillModelInvocationCmd(bm),
		NewSkillImportCmd(bm),
		NewSkillCheckSyncCmd(bm),
		NewSkillDiffCmd(bm),
		NewSkillSyncCmd(bm),
		NewSkillKeepStoreCmd(bm),
		NewSkillAcceptSourceCmd(bm),
		NewSkillRollbackCmd(bm),
		NewSkillDetachCmd(bm),
		NewSkillRebindCmd(bm),
		NewSkillDeleteCmd(bm),
	)
	return cmd
}

func NewSkillListCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List Skills in the Store",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			items, err := a.ListSkills()
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, map[string]any{"items": items, "total": len(items)})
			}
			if len(items) == 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "No Skills.")
				return nil
			}
			rows := make([][]string, 0, len(items))
			for _, s := range items {
				syncCol := s.SyncStatus
				if s.SyncStale {
					syncCol += " (stale)"
				}
				rows = append(rows, []string{
					fmt.Sprint(s.ID), s.Slug, s.Name, syncCol, skillBindingLabel(s),
				})
			}
			if err := printTable(cmd.OutOrStdout(), []string{"ID", "SLUG", "NAME", "SYNC", "BINDING"}, rows); err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "%d Skill(s)\n", len(items))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewSkillShowCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "show <slug-or-id>",
		Short: "Show one Skill and its Source Binding",
		Args:  exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveSkillArg(args[0])
			if err != nil {
				return err
			}
			s, err := a.ShowSkill(id)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, s)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Skill %d: %s\n", s.ID, s.Slug)
			fmt.Fprintf(cmd.OutOrStdout(), "Name: %s\nDescription: %s\n", s.Name, s.Description)
			fmt.Fprintf(cmd.OutOrStdout(), "Store digest: %s\nBaseline digest: %s\n", s.StoreDigest, s.BaselineDigest)
			fmt.Fprintf(cmd.OutOrStdout(), "Created: %s\nUpdated: %s\n", formatHumanTime(&s.CreatedAt), formatHumanTime(&s.UpdatedAt))
			fmt.Fprintf(cmd.OutOrStdout(), "Sync status: %s", s.SyncStatus)
			if s.SyncStale {
				fmt.Fprint(cmd.OutOrStdout(), " (stale)")
			}
			fmt.Fprintln(cmd.OutOrStdout())
			if s.SyncCheckedAt != nil {
				fmt.Fprintf(cmd.OutOrStdout(), "Sync checked: %s\n", formatHumanTime(s.SyncCheckedAt))
			}
			if s.LastSync != nil {
				fmt.Fprintf(cmd.OutOrStdout(), "Last sync: %s -> %s", s.LastSync.Action, s.LastSync.Result)
				if s.LastSync.Error != "" {
					fmt.Fprintf(cmd.OutOrStdout(), " (%s)", s.LastSync.Error)
				}
				fmt.Fprintln(cmd.OutOrStdout())
			}
			if s.Binding == nil {
				fmt.Fprintln(cmd.OutOrStdout(), "Binding: unbound")
				return nil
			}
			b := s.Binding
			fmt.Fprintf(cmd.OutOrStdout(), "Binding: Source %q (Source %d)\n", b.SourceName, b.SourceID)
			fmt.Fprintf(cmd.OutOrStdout(), "Path: %s\nDigest: %s\n", b.RelativeDir, b.Digest)
			if b.SourceCommit != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Commit: %s\n", b.SourceCommit)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Imported: %s\n", formatHumanTime(&b.ImportedAt))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

// skillBindingLabel renders one Skill's binding column for list output.
func skillBindingLabel(s app.Skill) string {
	if s.Binding == nil {
		return "unbound"
	}
	return fmt.Sprintf("Source %q (%s)", s.Binding.SourceName, s.Binding.RelativeDir)
}
