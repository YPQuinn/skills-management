package cli

import (
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

func NewTargetAssignCmd(bm *bootstrap.Manager) *cobra.Command {
	var skills, groups []string
	cmd := &cobra.Command{
		Use:   "assign <name-or-id>",
		Short: "Assign one or more Skills or Groups to a Target",
		Args:  exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			return targetAssignment(cmd, bm, args[0], skills, groups, true)
		},
	}
	cmd.Flags().StringArrayVar(&skills, "skill", nil, "Skill slug or id (repeatable)")
	cmd.Flags().StringArrayVar(&groups, "group", nil, "Group name or id (repeatable)")
	bindJSONFlag(cmd)
	return cmd
}

func NewTargetUnassignCmd(bm *bootstrap.Manager) *cobra.Command {
	var skills, groups []string
	cmd := &cobra.Command{
		Use:   "unassign <name-or-id>",
		Short: "Remove one or more Skill or Group Assignments from a Target",
		Args:  exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			return targetAssignment(cmd, bm, args[0], skills, groups, false)
		},
	}
	cmd.Flags().StringArrayVar(&skills, "skill", nil, "Skill slug or id (repeatable)")
	cmd.Flags().StringArrayVar(&groups, "group", nil, "Group name or id (repeatable)")
	bindJSONFlag(cmd)
	return cmd
}

// targetAssignment runs the shared assign/unassign flow: exactly one of
// --skill or --group must be given (each repeatable), the Target and all
// subjects resolve, and the mutation only changes desired state.
func targetAssignment(cmd *cobra.Command, bm *bootstrap.Manager, targetArg string, skills, groups []string, assign bool) error {
	if (len(skills) == 0) == (len(groups) == 0) {
		return app.Errorf(app.CodeInvalidArgument, "exactly one of --skill or --group is required")
	}
	kind := "skill"
	subjects := skills
	if len(groups) > 0 {
		kind = "group"
		subjects = groups
	}
	for _, s := range subjects {
		if strings.TrimSpace(s) == "" {
			return app.Errorf(app.CodeInvalidArgument, "--%s value must not be empty", kind)
		}
	}
	a, err := bm.App()
	if err != nil {
		return err
	}
	targetID, err := a.ResolveTargetArg(targetArg)
	if err != nil {
		return err
	}
	subjectIDs, err := resolveSubjectIDs(a, kind, subjects)
	if err != nil {
		return err
	}
	if assign {
		return runTargetAssign(cmd, a, targetID, kind, subjects, subjectIDs)
	}
	return runTargetUnassign(cmd, a, targetID, kind, subjects, subjectIDs)
}

func resolveSubjectIDs(a *app.App, kind string, subjects []string) ([]int64, error) {
	ids := make([]int64, 0, len(subjects))
	for _, s := range subjects {
		var (
			id  int64
			err error
		)
		if kind == "skill" {
			id, err = a.ResolveSkillArg(s)
		} else {
			id, err = a.ResolveGroupArg(s)
		}
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, nil
}

func runTargetAssign(cmd *cobra.Command, a *app.App, targetID int64, kind string, subjects []string, subjectIDs []int64) error {
	if len(subjectIDs) == 1 {
		in := app.AssignInput{Kind: kind}
		if kind == "skill" {
			in.SkillID = subjectIDs[0]
		} else {
			in.GroupID = subjectIDs[0]
		}
		as, err := a.AssignTarget(targetID, in)
		if err != nil {
			return err
		}
		if isJSON(cmd) {
			return printJSON(cmd, as)
		}
		fmt.Fprintf(cmd.OutOrStdout(), "Assigned %s %q to Target %d\n", as.Kind, subjects[0], targetID)
		return nil
	}
	view, err := a.AssignTargetBatch(targetID, kind, subjectIDs)
	if err != nil {
		return err
	}
	if isJSON(cmd) {
		return printJSON(cmd, view)
	}
	fmt.Fprintf(cmd.OutOrStdout(), "Assigned %d %s(s) to Target %d\n", len(subjectIDs), kind, targetID)
	return nil
}

func runTargetUnassign(cmd *cobra.Command, a *app.App, targetID int64, kind string, subjects []string, subjectIDs []int64) error {
	if len(subjectIDs) == 1 {
		view, err := a.UnassignTarget(targetID, kind, subjectIDs[0])
		if err != nil {
			return err
		}
		if isJSON(cmd) {
			return printJSON(cmd, view)
		}
		fmt.Fprintf(cmd.OutOrStdout(), "Removed %s Assignment %q from Target %d\n", kind, subjects[0], targetID)
		return nil
	}
	current, err := a.ShowTarget(targetID)
	if err != nil {
		return err
	}
	bySubject := assignmentIDsBySubject(current, kind)
	seen := make(map[int64]bool, len(subjectIDs))
	assignmentIDs := make([]int64, 0, len(subjectIDs))
	for _, sid := range subjectIDs {
		if seen[sid] {
			continue
		}
		seen[sid] = true
		aid, ok := bySubject[sid]
		if !ok {
			return app.Errorf(app.CodeNotFound, "no %s Assignment %d on Target %d", kind, sid, targetID)
		}
		assignmentIDs = append(assignmentIDs, aid)
	}
	view, err := a.UnassignTargetByIDs(targetID, assignmentIDs)
	if err != nil {
		return err
	}
	if isJSON(cmd) {
		return printJSON(cmd, view)
	}
	fmt.Fprintf(cmd.OutOrStdout(), "Removed %d %s Assignment(s) from Target %d\n", len(assignmentIDs), kind, targetID)
	return nil
}

func assignmentIDsBySubject(view *app.TargetView, kind string) map[int64]int64 {
	if kind == "skill" {
		m := make(map[int64]int64, len(view.DirectSkills))
		for _, a := range view.DirectSkills {
			if a.Skill != nil {
				m[a.Skill.ID] = a.ID
			}
		}
		return m
	}
	m := make(map[int64]int64, len(view.Groups))
	for _, a := range view.Groups {
		if a.Group != nil {
			m[a.Group.ID] = a.ID
		}
	}
	return m
}

// assignmentLabels renders Assignment views as quoted subject names.
func assignmentLabels(items []app.AssignmentView) string {
	parts := make([]string, 0, len(items))
	for _, it := range items {
		if it.Skill != nil {
			parts = append(parts, fmt.Sprintf("%q (%s)", it.Skill.Name, it.Skill.Slug))
		} else if it.Group != nil {
			parts = append(parts, fmt.Sprintf("%q (group)", it.Group.Name))
		}
	}
	return strings.Join(parts, ", ")
}

// desiredSkillLabels renders the desired set with its reasons.
func desiredSkillLabels(items []app.DesiredSkill) string {
	if len(items) == 0 {
		return "none"
	}
	parts := make([]string, 0, len(items))
	for _, d := range items {
		reasons := make([]string, 0, len(d.Reasons))
		for _, r := range d.Reasons {
			if r.Kind == "skill" {
				reasons = append(reasons, "direct")
			} else {
				reasons = append(reasons, "group "+r.GroupName)
			}
		}
		parts = append(parts, fmt.Sprintf("%s (%s)", d.Slug, strings.Join(reasons, ", ")))
	}
	return strings.Join(parts, "; ")
}
