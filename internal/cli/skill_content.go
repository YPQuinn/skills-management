package cli

import (
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

type skillFrontmatterFieldView struct {
	Key   string `json:"key"`
	Value string `json:"value"`
}

type skillContentJSONView struct {
	SkillID     int64                       `json:"skill_id"`
	Slug        string                      `json:"slug"`
	Path        string                      `json:"path"`
	Frontmatter []skillFrontmatterFieldView `json:"frontmatter"`
	Body        string                      `json:"body"`
}

func newSkillContentJSONView(c *app.SkillContent) skillContentJSONView {
	out := skillContentJSONView{
		SkillID:     c.SkillID,
		Slug:        c.Slug,
		Path:        c.Path,
		Frontmatter: make([]skillFrontmatterFieldView, 0, len(c.Frontmatter)),
		Body:        c.Body,
	}
	for _, f := range c.Frontmatter {
		out.Frontmatter = append(out.Frontmatter, skillFrontmatterFieldView{Key: f.Key, Value: f.Value})
	}
	return out
}

func NewSkillContentCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "content <slug-or-id>",
		Short: "Show a Skill's SKILL.md frontmatter and body",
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
			c, err := a.SkillContent(id)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, newSkillContentJSONView(c))
			}
			out := cmd.OutOrStdout()
			fmt.Fprintf(out, "Skill %d: %s (%s)\n", c.SkillID, c.Slug, c.Path)
			for _, f := range c.Frontmatter {
				fmt.Fprintf(out, "%s: %s\n", f.Key, f.Value)
			}
			if c.Body != "" {
				fmt.Fprintln(out)
				fmt.Fprint(out, c.Body)
				if !strings.HasSuffix(c.Body, "\n") {
					fmt.Fprintln(out)
				}
			}
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}

func NewSkillModelInvocationCmd(bm *bootstrap.Manager) *cobra.Command {
	var disable, enable bool
	cmd := &cobra.Command{
		Use:   "model-invocation <slug-or-id>",
		Short: "Enable or disable automatic model invocation for a Skill",
		Long: `Set or clear the disable-model-invocation frontmatter field in the
Skill's live Store SKILL.md. Exactly one of --disable or --enable is required.`,
		Example: `  skillctl skill model-invocation demo-skill --disable
  skillctl skill model-invocation demo-skill --enable`,
		Args: exactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			if disable == enable {
				return app.Errorf(app.CodeInvalidArgument, "exactly one of --disable or --enable is required")
			}
			a, err := bm.App()
			if err != nil {
				return err
			}
			id, err := a.ResolveSkillArg(args[0])
			if err != nil {
				return err
			}
			c, err := a.SetSkillModelInvocationDisabled(cmd.Context(), id, disable)
			if err != nil {
				return err
			}
			if isJSON(cmd) {
				return printJSON(cmd, newSkillContentJSONView(c))
			}
			state := "enabled"
			if disable {
				state = "disabled"
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Skill %q model invocation: %s\n", c.Slug, state)
			return nil
		},
	}
	cmd.Flags().BoolVar(&disable, "disable", false, "set disable-model-invocation: true")
	cmd.Flags().BoolVar(&enable, "enable", false, "clear disable-model-invocation")
	bindJSONFlag(cmd)
	return cmd
}
