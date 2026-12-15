package cli

import (
	"fmt"

	"github.com/spf13/cobra"

	"skillctl/internal/bootstrap"
)

type statusJSON struct {
	State   string `json:"state"`
	Message string `json:"message,omitempty"`
}

func NewStatusCmd(bm *bootstrap.Manager) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "status",
		Short: "Show the Skill Manager state",
		Args:  noArgs,
		RunE: func(cmd *cobra.Command, args []string) error {
			st, err := bm.Detect()
			if isJSON(cmd) {
				resp := statusJSON{State: string(st)}
				if err != nil {
					resp.Message = err.Error()
				}
				if jerr := printJSON(cmd, resp); jerr != nil {
					return jerr
				}
				if err != nil {
					return partialFailure{msg: err.Error(), cause: err}
				}
				return nil
			}
			if err != nil {
				// invalid configuration is a validation failure: exit 2
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Status: %s\n", st)
			return nil
		},
	}
	bindJSONFlag(cmd)
	return cmd
}
