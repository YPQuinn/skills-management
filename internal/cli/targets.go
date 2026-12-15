package cli

import (
	"fmt"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
	"skillctl/internal/target"
)

// NewTargetCmd builds the noun-first `skillctl target` command group.
func NewTargetCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "target",
		Short: "Manage Agent Targets",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			return cmd.Help()
		},
	}
	cmd.AddCommand(
		NewTargetAddCmd(bm),
		NewTargetListCmd(bm),
		NewTargetShowCmd(bm),
		NewTargetAdaptersCmd(),
		NewTargetStatusCmd(bm),
		NewTargetDistributeCmd(bm),
		NewTargetLinkCmd(bm),
		NewTargetUnlinkCmd(bm),
		NewTargetAdoptCmd(bm),
		NewTargetAssignCmd(bm),
		NewTargetUnassignCmd(bm),
		NewTargetDeleteCmd(bm),
	)
	return cmd
}

type adapterDetectionJSON struct {
	Status     string   `json:"status"`
	Evidence   []string `json:"evidence"`
	DetectedAt string   `json:"detected_at"`
}

type adapterJSONView struct {
	Key       string               `json:"key"`
	Name      string               `json:"name"`
	Detection adapterDetectionJSON `json:"detection"`
}

func NewTargetAdaptersCmd() *cobra.Command {
	cmd := &cobra.Command{
		Use:   "adapters",
		Short: "List built-in Target Adapters and their advisory detection status",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			detections := target.DetectAll(target.DefaultDetectionOptions())
			if isJSON(cmd) {
				items := make([]adapterJSONView, 0, len(detections))
				for _, d := range detections {
					a, _ := target.ByKey(d.Adapter)
					ev := d.Evidence
					if ev == nil {
						ev = []string{}
					}
					items = append(items, adapterJSONView{
						Key:  a.Key,
						Name: a.Name,
						Detection: adapterDetectionJSON{
							Status:     string(d.Status),
							Evidence:   ev,
							DetectedAt: d.DetectedAt.UTC().Format(time.RFC3339Nano),
						},
					})
				}
				return printJSON(cmd, map[string]any{"items": items, "total": len(items)})
			}
			rows := make([][]string, 0, len(detections))
			for _, d := range detections {
				a, _ := target.ByKey(d.Adapter)
				rows = append(rows, []string{a.Key, a.Name, string(d.Status)})
			}
			if err := printTable(cmd.OutOrStdout(), []string{"KEY", "NAME", "STATUS"}, rows); err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "%d Target Adapter(s)\n", len(detections))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewTargetAddCmd(bm *bootstrap.Manager) *cobra.Command {
	var adapter, scope, project, path, name string
	cmd := &cobra.Command{
		Use:   "add",
		Short: "Register a Target",
		Long: `Register one Target. A built-in adapter form is
--adapter <adapter> --scope user
--adapter <adapter> --scope project --project <root>
and a custom container form is --path <dir>. Registration is read-only and
returns the existing Target when the resolved path is already registered.

Run "skillctl target adapters" to list available Target Adapter keys.`,
		Args: noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			// The flag contract is validated before the installation is
			// touched; an explicitly set empty value still counts as set.
			pathSet := cmd.Flags().Changed("path")
			adapterSet := cmd.Flags().Changed("adapter")
			scopeSet := cmd.Flags().Changed("scope")
			projectSet := cmd.Flags().Changed("project")
			if pathSet == adapterSet {
				return app.Errorf(app.CodeInvalidArgument, "exactly one of --path or --adapter is required")
			}
			if pathSet {
				if scopeSet || projectSet {
					return app.Errorf(app.CodeInvalidArgument, "--scope and --project cannot be combined with --path")
				}
			} else if !scopeSet || (scope != "user" && scope != "project") {
				return app.Errorf(app.CodeInvalidArgument, "--scope must be %q or %q", "user", "project")
			} else if scope == "project" && !projectSet {
				return app.Errorf(app.CodeInvalidArgument, "--project is required for a project Target")
			} else if scope == "user" && projectSet {
				return app.Errorf(app.CodeInvalidArgument, "--project cannot be combined with --scope user")
			}
			a, err := bm.App()
			if err != nil {
				return err
			}
			view, err := a.RegisterTarget(app.TargetInput{
				Name: name, Adapter: adapter, Scope: scope, ProjectRoot: project, Path: path,
			})
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, view)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Registered Target %d %q -> %s\n", view.ID, view.Name, view.Path)
			fmt.Fprintf(cmd.OutOrStdout(), "Adapter: %s (scope %s)\n", view.Adapter, view.Scope)
			return nil
		},
	}
	cmd.Flags().StringVar(&adapter, "adapter", "", "built-in Target Adapter key")
	cmd.Flags().StringVar(&scope, "scope", "", "user or project")
	cmd.Flags().StringVar(&project, "project", "", "project root directory (project scope)")
	cmd.Flags().StringVar(&path, "path", "", "custom Skills container path (absolute or ~/...)")
	cmd.Flags().StringVar(&name, "name", "", "operator-facing Target name")
	bindJSONFlag(cmd)
	return cmd
}

func NewTargetListCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List registered Targets",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			items, err := a.ListTargets()
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, map[string]any{"items": items, "total": len(items)})
			}
			if len(items) == 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "No Targets.")
				return nil
			}
			rows := make([][]string, 0, len(items))
			for _, t := range items {
				lastRes := t.LastResult
				if lastRes == "" {
					lastRes = "never"
				}
				if t.Stale {
					lastRes += " (stale)"
				}
				rows = append(rows, []string{
					fmt.Sprint(t.ID), t.Name, t.Adapter, t.Scope, lastRes, t.Path,
				})
			}
			if err := printTable(cmd.OutOrStdout(), []string{"ID", "NAME", "ADAPTER", "SCOPE", "LAST RESULT", "PATH"}, rows); err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "%d Target(s)\n", len(items))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewTargetShowCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "show <name-or-id>",
		Short: "Show one Target with its Assignments and desired Skill set",
		Args:  exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveTargetArg(args[0])
			if err != nil {
				return err
			}
			t, err := a.ShowTarget(id)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, t)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Target %d: %s\n", t.ID, t.Name)
			fmt.Fprintf(cmd.OutOrStdout(), "Path: %s\nAdapter: %s (scope %s)\n", t.Path, t.Adapter, t.Scope)
			if len(t.CompatibleAdapters) > 0 {
				fmt.Fprintf(cmd.OutOrStdout(), "Compatible adapters: %s\n", strings.Join(t.CompatibleAdapters, ", "))
			}
			if len(t.DirectSkills) == 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "Direct Skill Assignments: none")
			} else {
				fmt.Fprintf(cmd.OutOrStdout(), "Direct Skill Assignments: %s\n", assignmentLabels(t.DirectSkills))
			}
			if len(t.Groups) == 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "Group Assignments: none")
			} else {
				fmt.Fprintf(cmd.OutOrStdout(), "Group Assignments: %s\n", assignmentLabels(t.Groups))
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Desired Skills: %s\n", desiredSkillLabels(t.DesiredSkills))
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}
