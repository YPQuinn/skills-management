package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
	"skillctl/internal/distribution"
)

// NewTargetStatusCmd shows one or all Targets' Distribution Status, refreshing
// the observation on request.
func NewTargetStatusCmd(bm *bootstrap.Manager) *cobra.Command {
	var refresh, all bool
	cmd := &cobra.Command{
		Use:   "status [<name-or-id> | --all]",
		Short: "Show Distribution Status for one or all Targets",
		Long: `Show the desired and last-observed presence of every Skill at one
Target (or every registered Target with --all) together with observation
freshness and the latest reconciliation outcome. With --refresh a fresh
coherent inspection runs first.`,
		Args: singleOrAllArgs(&all),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			if all {
				return runTargetStatusAll(cmd, a, refresh)
			}
			id, err := a.ResolveTargetArg(args[0])
			if err != nil {
				return err
			}
			st, err := loadTargetStatus(cmd, a, id, refresh)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, st)
			}
			printDistributionStatus(cmd, st)
			return nil
		},
	}
	cmd.Flags().BoolVar(&refresh, "refresh", false, "run a fresh inspection first")
	cmd.Flags().BoolVar(&all, "all", false, "show status for every registered Target")
	bindJSONFlag(cmd)
	return cmd
}

func loadTargetStatus(cmd *cobra.Command, a *app.App, id int64, refresh bool) (*app.DistributionStatus, error) {
	if refresh {
		return a.InspectTarget(cmd.Context(), id)
	}
	tv, err := a.ShowTarget(id)
	if err != nil {
		return nil, err
	}
	return tv.Distribution, nil
}

func runTargetStatusAll(cmd *cobra.Command, a *app.App, refresh bool) error {
	targets, err := a.ListTargets()
	if err != nil {
		return err
	}
	items := make([]*app.DistributionStatus, 0, len(targets))
	failed := 0
	for _, t := range targets {
		st, serr := loadTargetStatus(cmd, a, t.ID, refresh)
		if serr != nil {
			failed++
			st = &app.DistributionStatus{
				TargetID:   t.ID,
				Name:       t.Name,
				Path:       t.Path,
				State:      distribution.StateInvalid,
				StateError: serr.Error(),
				Items:      []app.DistributionItemView{},
			}
		} else if refresh && st.Stale {
			failed++
		}
		items = append(items, st)
	}
	if isJSON(cmd) {
		if err := printJSON(cmd, map[string]any{"items": items, "total": len(items)}); err != nil {
			return err
		}
	} else if len(items) == 0 {
		fmt.Fprintln(cmd.OutOrStdout(), "No Targets.")
	} else {
		for i, st := range items {
			if i > 0 {
				fmt.Fprintln(cmd.OutOrStdout())
			}
			printDistributionStatus(cmd, st)
		}
	}
	if failed > 0 {
		return exitPartial("%d Target(s) failed inspection", failed)
	}
	return nil
}

// NewTargetDistributeCmd reconciles one or all Targets with their Assignments,
// with a dry-run plan mode.
func NewTargetDistributeCmd(bm *bootstrap.Manager) *cobra.Command {
	var dryRun, all bool
	cmd := &cobra.Command{
		Use:   "distribute [<name-or-id> | --all]",
		Short: "Reconcile one or all Targets with their Assignments",
		Long: `Inspect one Target (or every registered Target with --all) and create
missing desired links before removing no-longer-desired Managed Links.
Creation is atomic and never overwrites an existing entry; removal only ever
unlinks a symlink that still matches its ownership record. A desired broken
link is reported and left untouched. A no-longer-desired Managed Link whose
ownership can still be verified is unlinked, including when its destination is
broken. Conflicts and ownership-lost paths are left on disk. --dry-run prints
the predicted plan without mutating.`,
		Example: `  skillctl target distribute demo-target --dry-run
  skillctl target distribute demo-target
  skillctl target distribute --all`,
		Args: singleOrAllArgs(&all),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			if all {
				return runTargetDistributeAll(cmd, a, dryRun)
			}
			id, err := a.ResolveTargetArg(args[0])
			if err != nil {
				return err
			}
			res, err := a.DistributeTarget(cmd.Context(), id, dryRun)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				if err := printJSON(cmd, res); err != nil {
					return err
				}
			} else {
				printDistributionResult(cmd, res)
			}
			if res.Outcome != distribution.ResultSucceeded {
				return exitPartial("Target %d distribution: %s", id, res.Outcome)
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&dryRun, "dry-run", false, "print the predicted plan without mutating")
	cmd.Flags().BoolVar(&all, "all", false, "reconcile every registered Target")
	bindJSONFlag(cmd)
	return cmd
}

func runTargetDistributeAll(cmd *cobra.Command, a *app.App, dryRun bool) error {
	targets, err := a.ListTargets()
	if err != nil {
		return err
	}
	items := make([]*app.DistributionResult, 0, len(targets))
	partialCount := 0
	for _, t := range targets {
		res, derr := a.DistributeTarget(cmd.Context(), t.ID, dryRun)
		if derr != nil {
			partialCount++
			res = &app.DistributionResult{
				TargetID: t.ID,
				DryRun:   dryRun,
				Outcome:  distribution.ResultFailed,
				Error:    derr.Error(),
				Items:    []app.DistributionItemResult{},
			}
		} else if res.Outcome != distribution.ResultSucceeded {
			partialCount++
		}
		items = append(items, res)
	}
	if isJSON(cmd) {
		if err := printJSON(cmd, map[string]any{"items": items, "total": len(items)}); err != nil {
			return err
		}
	} else if len(items) == 0 {
		fmt.Fprintln(cmd.OutOrStdout(), "No Targets.")
	} else {
		for _, res := range items {
			printDistributionResult(cmd, res)
		}
	}
	if partialCount > 0 {
		return exitPartial("%d Target(s) had partial, blocked, or failed distribution", partialCount)
	}
	return nil
}
