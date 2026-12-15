package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

// NewTargetLinkCmd creates Managed Links for one or more desired Skills at one
// Target without reconciling the rest.
func NewTargetLinkCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "link <name-or-id> <skill-slug-or-id>...",
		Short: "Create Managed Links for selected Skills at a Target",
		Long: `Establish Managed Links for one or more assigned Skills at a Target
under a single lock acquisition without reconciling unrelated Skills.`,
		Example: `  skillctl target link demo-target alpha
  skillctl target link demo-target alpha beta`,
		Args: minArgs(2),
		RunE: func(cmd *cobra.Command, args []string) error {
			return runTargetLinks(cmd, bm, args, true)
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

// NewTargetUnlinkCmd removes Managed Links for one or more Skills at one
// Target without deleting their Assignments.
func NewTargetUnlinkCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "unlink <name-or-id> <skill-slug-or-id>...",
		Short: "Remove Managed Links for selected Skills at a Target",
		Long: `Remove Managed Links for one or more Skills at a Target while keeping
their Assignments, or remove orphaned Managed Links whose desired state is
absent.`,
		Example: `  skillctl target unlink demo-target alpha
  skillctl target unlink demo-target alpha beta`,
		Args: minArgs(2),
		RunE: func(cmd *cobra.Command, args []string) error {
			return runTargetLinks(cmd, bm, args, false)
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func runTargetLinks(cmd *cobra.Command, bm *bootstrap.Manager, args []string, create bool) error {
	a, err := bm.App()
	if err != nil {
		return err
	}
	targetID, err := a.ResolveTargetArg(args[0])
	if err != nil {
		return err
	}
	skillIDs := make([]int64, 0, len(args)-1)
	for _, arg := range args[1:] {
		id, err := a.ResolveSkillArg(arg)
		if err != nil {
			return err
		}
		skillIDs = append(skillIDs, id)
	}
	var st *app.DistributionStatus
	if create {
		st, err = a.LinkTargetSkills(cmd.Context(), targetID, skillIDs)
	} else {
		st, err = a.UnlinkTargetSkills(cmd.Context(), targetID, skillIDs)
	}
	if err != nil {
		return err
	}
	if isJSON(cmd) {
		return printJSON(cmd, st)
	}
	printDistributionStatus(cmd, st)
	return nil
}

// NewTargetAdoptCmd explicitly adopts one eligible existing symlink as a
// Managed Link.
func NewTargetAdoptCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "adopt <name-or-id> <skill-slug-or-id>",
		Short: "Adopt an existing symlink as a Managed Link",
		Long: `Adopt one existing symlink at the Target whose fresh physical
resolution points exactly at the currently desired Store Skill. The link is
never rewritten; its existing raw target is recorded as ownership. Files,
directories, and wrong-target links cannot be adopted. Distribution never
adopts implicitly.`,
		Example: `  skillctl target adopt demo-target demo-skill`,
		Args:    exactArgs(2),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			targetID, err := a.ResolveTargetArg(args[0])
			if err != nil {
				return err
			}
			skillID, err := a.ResolveSkillArg(args[1])
			if err != nil {
				return err
			}
			res, err := a.AdoptTargetLink(cmd.Context(), targetID, skillID)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, res)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Adopted %q at Target %d: %s -> %s\n",
				res.Slug, res.TargetID, res.LinkPath, res.RawTarget)
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

// printDistributionStatus renders the human status view.
func printDistributionStatus(cmd *cobra.Command, st *app.DistributionStatus) {
	fmt.Fprintf(cmd.OutOrStdout(), "Target %d: %s\n", st.TargetID, st.Name)
	fmt.Fprintf(cmd.OutOrStdout(), "Path: %s\n", st.Path)
	state := st.State
	if state == "" {
		state = "stored"
	}
	fmt.Fprintf(cmd.OutOrStdout(), "State: %s", state)
	if st.InspectedAt != nil {
		fmt.Fprintf(cmd.OutOrStdout(), " (inspected %s)", formatHumanTime(st.InspectedAt))
	}
	if st.Stale {
		fmt.Fprint(cmd.OutOrStdout(), " [stale]")
	}
	fmt.Fprintln(cmd.OutOrStdout())
	if st.StateError != "" {
		fmt.Fprintf(cmd.OutOrStdout(), "Error: %s\n", st.StateError)
	}
	if len(st.Items) == 0 {
		fmt.Fprintln(cmd.OutOrStdout(), "No Skills to distribute.")
	}
	for _, it := range st.Items {
		line := fmt.Sprintf("  %s: %s + %s", it.Slug, it.Desired, it.Observed)
		if it.Adoptable {
			line += " (adoptable)"
		}
		if it.LastResult != "" {
			line += fmt.Sprintf(" [last: %s]", it.LastResult)
		}
		if it.Stale {
			line += " [stale]"
		}
		fmt.Fprintln(cmd.OutOrStdout(), line)
	}
	if st.LastResult != "" {
		fmt.Fprintf(cmd.OutOrStdout(), "Latest outcome: %s", st.LastResult)
		if st.LastCompletedAt != nil {
			fmt.Fprintf(cmd.OutOrStdout(), " (%s)", formatHumanTime(st.LastCompletedAt))
		}
		fmt.Fprintln(cmd.OutOrStdout())
	}
}

// printDistributionResult renders the human reconciliation result.
func printDistributionResult(cmd *cobra.Command, res *app.DistributionResult) {
	mode := "distribution"
	if res.DryRun {
		mode = "plan"
	}
	fmt.Fprintf(cmd.OutOrStdout(), "Target %d %s: %s\n", res.TargetID, mode, res.Outcome)
	if res.Error != "" {
		fmt.Fprintf(cmd.OutOrStdout(), "Error: %s\n", res.Error)
	}
	for _, item := range res.Items {
		line := fmt.Sprintf("  %s %q: %s", item.Result, item.Slug, item.Action)
		if item.Error != "" {
			line += fmt.Sprintf(" (%s)", item.Error)
		}
		fmt.Fprintln(cmd.OutOrStdout(), line)
	}
	if !res.DryRun {
		fmt.Fprintf(cmd.OutOrStdout(), "Summary: %d total, %d created, %d removed, %d adopted, %d blocked, %d failed\n",
			res.Summary.Total, res.Summary.Created, res.Summary.Removed, res.Summary.Adopted,
			res.Summary.BlockedConflict+res.Summary.BlockedBroken+res.Summary.OwnershipLost, res.Summary.Failed)
	}
}
