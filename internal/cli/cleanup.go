package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

func NewSourceDeleteCmd(bm *bootstrap.Manager) *cobra.Command {
	var detach, yes bool
	cmd := &cobra.Command{
		Use:   "delete <name-or-id>",
		Short: "Delete a Source, optionally detaching bound Skills",
		Long: `Delete one Source. Bound Skills block deletion unless --detach-skills
is set; those Skills are detached and never deleted.`,
		Example: `  skillctl source delete local
  skillctl source delete local --detach-skills --yes`,
		Args: exactArgs(1),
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
			if !(jsonOut && yes) {
				preview, err := a.PreviewDeleteSource(id)
				if err != nil {
					return err
				}
				if len(preview.BoundSkills) > 0 && !detach {
					return app.Errorf(app.CodeConflict,
						"Source %q still has %d bound Skill(s); pass --detach-skills to detach them first",
						preview.Name, len(preview.BoundSkills))
				}
				if !jsonOut {
					printSourceDeletePreview(cmd, preview)
				}
				if err := confirmOrYes(cmd, yes, fmt.Sprintf("Delete Source %q?", preview.Name)); err != nil {
					return err
				}
			}
			res, err := a.DeleteSource(cmd.Context(), id, detach)
			if err != nil {
				return err
			}
			if jsonOut {
				return printJSON(cmd, res)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Deleted Source %q\n", res.Name)
			if len(res.Detached) > 0 {
				fmt.Fprintf(cmd.OutOrStdout(), "Detached %d Skill(s): %s\n", len(res.Detached), skillRefsCSV(res.Detached))
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&detach, "detach-skills", false, "detach bound Skills instead of blocking")
	cmd.Flags().BoolVar(&yes, "yes", false, "skip the confirmation prompt")
	bindJSONFlag(cmd)
	return cmd
}

func NewTargetDeleteCmd(bm *bootstrap.Manager) *cobra.Command {
	var yes bool
	cmd := &cobra.Command{
		Use:   "delete <name-or-id>",
		Short: "Delete a Target registration after cleaning Managed Links",
		Long: `Remove every verifiable Managed Link and then the Target
registration. The Target container is never deleted. Paths whose ownership
can no longer be proven are left untouched.`,
		Example: `  skillctl target delete demo-target
  skillctl target delete demo-target --yes`,
		Args: exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveTargetArg(args[0])
			if err != nil {
				return err
			}
			jsonOut := isJSON(cmd)
			if !(jsonOut && yes) {
				preview, err := a.PreviewDeleteTarget(id)
				if err != nil {
					return err
				}
				if !jsonOut {
					printTargetDeletePreview(cmd, preview)
				}
				if err := confirmOrYes(cmd, yes, fmt.Sprintf("Delete Target %q?", preview.Target.Name)); err != nil {
					return err
				}
			}
			res, err := a.DeleteTarget(cmd.Context(), id)
			if err != nil {
				return err
			}
			if jsonOut {
				return printJSON(cmd, res)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Deleted Target %q (container kept)\n", res.Target.Name)
			printCleanupLinks(cmd, res.Links)
			return nil
		},
	}
	cmd.Flags().BoolVar(&yes, "yes", false, "skip the confirmation prompt")
	bindJSONFlag(cmd)
	return cmd
}

func NewGroupDeleteCmd(bm *bootstrap.Manager) *cobra.Command {
	var unassign, yes bool
	cmd := &cobra.Command{
		Use:   "delete <name-or-id>",
		Short: "Delete a Group, optionally unassigning it from Targets",
		Long: `Delete one Group. Assigned Targets block deletion unless
--unassign is set, which removes those Group Assignments. Managed Links
are not removed; run Distribution afterwards if Target entries should
change.`,
		Example: `  skillctl group delete demo
  skillctl group delete demo --unassign --yes`,
		Args: exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveGroupArg(args[0])
			if err != nil {
				return err
			}
			jsonOut := isJSON(cmd)
			if !(jsonOut && yes) {
				preview, err := a.PreviewDeleteGroup(id)
				if err != nil {
					return err
				}
				if len(preview.Targets) > 0 && !unassign {
					return app.Errorf(app.CodeConflict,
						"Group %q is assigned to %d Target(s); pass --unassign to remove those Assignments first",
						preview.Group.Name, len(preview.Targets))
				}
				if !jsonOut {
					printGroupDeletePreview(cmd, preview)
				}
				if err := confirmOrYes(cmd, yes, fmt.Sprintf("Delete Group %q?", preview.Group.Name)); err != nil {
					return err
				}
			}
			res, err := a.DeleteGroup(cmd.Context(), id, unassign)
			if err != nil {
				return err
			}
			if jsonOut {
				return printJSON(cmd, res)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Deleted Group %q\n", res.Group.Name)
			if len(res.Unassigned) > 0 {
				fmt.Fprintf(cmd.OutOrStdout(), "Unassigned from %d Target(s)\n", len(res.Unassigned))
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&unassign, "unassign", false, "remove Group Assignments instead of blocking")
	cmd.Flags().BoolVar(&yes, "yes", false, "skip the confirmation prompt")
	bindJSONFlag(cmd)
	return cmd
}
