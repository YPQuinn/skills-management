package cli

import (
	"errors"
	"fmt"
	"strings"

	"github.com/spf13/cobra"

	"skillctl/internal/app"
	"skillctl/internal/bootstrap"
)

// syncSummaryJSONView mirrors the REST synchronization batch summary.
type syncSummaryJSONView struct {
	Total          int `json:"total"`
	NoOp           int `json:"no_op"`
	Updated        int `json:"updated"`
	KeptStore      int `json:"kept_store"`
	AcceptedSource int `json:"accepted_source"`
	Skipped        int `json:"skipped"`
	Blocked        int `json:"blocked"`
	Failed         int `json:"failed"`
	RolledBack     int `json:"rolled_back"`
}

// syncBatchJSONView is the --json shape of one Source synchronization batch:
// the item results plus the summary, matching the REST response.
type syncBatchJSONView struct {
	Items   []syncItemJSONView  `json:"items"`
	Summary syncSummaryJSONView `json:"summary"`
}

type sourceSyncAllItemJSON struct {
	SourceID   int64               `json:"source_id"`
	SourceName string              `json:"source_name"`
	Items      []syncItemJSONView  `json:"items"`
	Summary    syncSummaryJSONView `json:"summary"`
	Code       string              `json:"code,omitempty"`
	Message    string              `json:"message,omitempty"`
}

func newSyncBatchView(r *app.SyncSkillsResult) syncBatchJSONView {
	out := syncBatchJSONView{
		Items: make([]syncItemJSONView, 0, len(r.Items)),
		Summary: syncSummaryJSONView{
			Total: r.Summary.Total, NoOp: r.Summary.NoOp, Updated: r.Summary.Updated,
			KeptStore: r.Summary.KeptStore, AcceptedSource: r.Summary.AcceptedSource,
			Skipped: r.Summary.Skipped, Blocked: r.Summary.Blocked,
			Failed: r.Summary.Failed, RolledBack: r.Summary.RolledBack,
		},
	}
	for _, it := range r.Items {
		out.Items = append(out.Items, newSyncItemView(&it))
	}
	return out
}

// NewSourceSyncCmd synchronizes every Skill bound to one or all Sources.
func NewSourceSyncCmd(bm *bootstrap.Manager) *cobra.Command {
	var all bool
	cmd := &cobra.Command{
		Use:   "sync [<name-or-id> | --all]",
		Short: "Synchronize Skills bound to one or all Sources",
		Long: `Synchronize every Skill bound to one Source (or every registered Source
with --all) using a single fresh coherent check per Source. Each Skill then
applies the safe synchronization rules on its own: source_changed updates
automatically, store_changed and conflict are skipped until an explicit
action, and missing or invalid entries are blocked. One Skill's failure never
rolls back another's success.`,
		Example: `  skillctl source sync local
  skillctl source sync --all`,
		Args: singleOrAllArgs(&all),
		RunE: func(cmd *cobra.Command, args []string) error {
			a, err := bm.App()
			if err != nil {
				return err
			}
			if all {
				return runSourceSyncAll(cmd, a)
			}
			sourceID, err := a.ResolveSourceArg(args[0])
			if err != nil {
				return err
			}
			result, err := a.SyncSkills(cmd.Context(), sourceID)
			if err != nil {
				return err
			}
			partial := syncBatchPartial(result)
			if isJSON(cmd) {
				if err := printJSON(cmd, newSyncBatchView(result)); err != nil {
					return err
				}
				return partial
			}
			printSyncBatchHuman(cmd, result)
			return partial
		},
	}
	cmd.Flags().BoolVar(&all, "all", false, "synchronize every registered Source")
	bindJSONFlag(cmd)
	return cmd
}

func runSourceSyncAll(cmd *cobra.Command, a *app.App) error {
	list, err := a.ListSources()
	if err != nil {
		return err
	}
	jsonItems := make([]sourceSyncAllItemJSON, 0, len(list))
	type entry struct {
		id     int64
		name   string
		result *app.SyncSkillsResult
		err    error
	}
	entries := make([]entry, 0, len(list))
	partialCount := 0
	for _, src := range list {
		res, serr := a.SyncSkills(cmd.Context(), src.ID)
		entries = append(entries, entry{id: src.ID, name: src.Name, result: res, err: serr})
		if serr != nil {
			partialCount++
			code := app.CodeInternal
			var ae *app.Error
			if errors.As(serr, &ae) {
				code = ae.Code
			}
			jsonItems = append(jsonItems, sourceSyncAllItemJSON{
				SourceID: src.ID, SourceName: src.Name, Items: []syncItemJSONView{},
				Code: code, Message: serr.Error(),
			})
			continue
		}
		batch := newSyncBatchView(res)
		if syncBatchPartial(res) != nil {
			partialCount++
		}
		jsonItems = append(jsonItems, sourceSyncAllItemJSON{
			SourceID: src.ID, SourceName: src.Name, Items: batch.Items, Summary: batch.Summary,
		})
	}
	if isJSON(cmd) {
		if err := printJSON(cmd, map[string]any{"items": jsonItems, "total": len(jsonItems)}); err != nil {
			return err
		}
	} else if len(entries) == 0 {
		fmt.Fprintln(cmd.OutOrStdout(), "No Sources.")
	} else {
		for _, e := range entries {
			fmt.Fprintf(cmd.OutOrStdout(), "Source %d: %s\n", e.id, e.name)
			if e.err != nil {
				fmt.Fprintf(cmd.OutOrStdout(), "Failed %q: %s\n", e.name, e.err)
				continue
			}
			printSyncBatchHuman(cmd, e.result)
		}
	}
	if partialCount > 0 {
		return exitPartial("%d Source(s) had skipped, blocked, or failed items", partialCount)
	}
	return nil
}

func syncBatchPartial(result *app.SyncSkillsResult) error {
	n := result.Summary.Skipped + result.Summary.Blocked + result.Summary.Failed
	if n > 0 {
		return exitPartial("%d item(s) were skipped, blocked, or failed", n)
	}
	return nil
}

// printSyncBatchHuman prints every item outcome followed by the batch
// summary.
func printSyncBatchHuman(cmd *cobra.Command, result *app.SyncSkillsResult) {
	for _, it := range result.Items {
		switch it.Result {
		case "updated":
			fmt.Fprintf(cmd.OutOrStdout(), "Updated %q from %s\n", it.Slug, it.Revision)
		case "no_op":
			fmt.Fprintf(cmd.OutOrStdout(), "In sync: %q\n", it.Slug)
		case "skipped":
			fmt.Fprintf(cmd.OutOrStdout(), "Skipped %q: %s requires an explicit action\n", it.Slug, it.Status)
		case "blocked":
			fmt.Fprintf(cmd.OutOrStdout(), "Blocked %q: %s\n", it.Slug, it.ErrorMessage)
		case "failed":
			fmt.Fprintf(cmd.OutOrStdout(), "Failed %q: [%s] %s\n", it.Slug, it.ErrorCode, it.ErrorMessage)
		}
	}
	s := result.Summary
	fmt.Fprintf(cmd.OutOrStdout(), "Summary: %d total, %d in sync, %d updated, %d skipped, %d blocked, %d failed\n",
		s.Total, s.NoOp, s.Updated, s.Skipped, s.Blocked, s.Failed)
}

// printDiffHuman prints the three comparisons with their unified text.
func printDiffHuman(cmd *cobra.Command, r *app.DiffResult) {
	fmt.Fprintf(cmd.OutOrStdout(), "Skill %q: source %s, store %s, baseline %s\n",
		r.Slug, shortDigest(r.SourceDigest), shortDigest(r.StoreDigest), shortDigest(r.BaselineDigest))
	for _, c := range r.Comparisons {
		fmt.Fprintf(cmd.OutOrStdout(), "%s -> %s\n", c.From, c.To)
		if len(c.Entries) == 0 {
			fmt.Fprintln(cmd.OutOrStdout(), "  (identical)")
			continue
		}
		for _, e := range c.Entries {
			fmt.Fprintf(cmd.OutOrStdout(), "  %s %s", e.Path, strings.Join(e.Changes, "+"))
			if e.From != nil && e.To != nil {
				fmt.Fprintf(cmd.OutOrStdout(), " (%s %s -> %s %s)", e.From.Kind, shortDigest(e.From.Digest), e.To.Kind, shortDigest(e.To.Digest))
			} else if e.From != nil {
				fmt.Fprintf(cmd.OutOrStdout(), " (%s %s)", e.From.Kind, shortDigest(e.From.Digest))
			} else if e.To != nil {
				fmt.Fprintf(cmd.OutOrStdout(), " (%s %s)", e.To.Kind, shortDigest(e.To.Digest))
			}
			fmt.Fprintln(cmd.OutOrStdout())
			if e.Text != nil && e.Text.Unified != "" {
				fmt.Fprint(cmd.OutOrStdout(), e.Text.Unified)
			}
		}
	}
}

func shortDigest(d string) string {
	if len(d) > 8 {
		return d[:8]
	}
	if d == "" {
		return "-"
	}
	return d
}
