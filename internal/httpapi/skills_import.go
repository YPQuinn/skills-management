package httpapi

import (
	"net/http"

	"skillctl/internal/app"
)

// importSkillSelectorJSON selects one Source Inventory entry by exact
// relative path or by unique Inventory name, with per-entry slug override
// and replace permission.
type importSkillSelectorJSON struct {
	RelativeDir string  `json:"relative_dir"`
	Name        string  `json:"name"`
	Slug        *string `json:"slug"`
	Replace     bool    `json:"replace"`
}

// importSkillsRequest is one batch import: the Source id, either every
// Inventory entry (all) or an explicit selector list, and the batch-level
// allow_large override.
type importSkillsRequest struct {
	SourceID   int64                     `json:"source_id"`
	All        bool                      `json:"all"`
	Selectors  []importSkillSelectorJSON `json:"selectors"`
	AllowLarge bool                      `json:"allow_large"`
}

// importItemResultJSON is one batch item's stable outcome.
type importItemResultJSON struct {
	Status        string                  `json:"status"`
	RelativeDir   string                  `json:"relative_dir"`
	RequestedSlug string                  `json:"requested_slug,omitempty"`
	Slug          string                  `json:"slug,omitempty"`
	SkillID       int64                   `json:"skill_id,omitempty"`
	Code          string                  `json:"code,omitempty"`
	Message       string                  `json:"message,omitempty"`
	Replaces      *importReplacesInfoJSON `json:"replaces,omitempty"`
	Impact        *importImpactJSON       `json:"impact,omitempty"`
}

type importImpactGroupJSON struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

type importImpactTargetJSON struct {
	ID     int64                   `json:"id"`
	Name   string                  `json:"name"`
	Direct bool                    `json:"direct"`
	Groups []importImpactGroupJSON `json:"groups,omitempty"`
}

type importImpactJSON struct {
	Groups  []importImpactGroupJSON  `json:"groups"`
	Targets []importImpactTargetJSON `json:"targets"`
}

type importReplacesInfoJSON struct {
	SkillID int64  `json:"skill_id"`
	Slug    string `json:"slug"`
	Name    string `json:"name"`
}

type importSummaryJSON struct {
	Total           int `json:"total"`
	Imported        int `json:"imported"`
	AlreadyImported int `json:"already_imported"`
	SkippedConflict int `json:"skipped_conflict"`
	Replaced        int `json:"replaced"`
	Failed          int `json:"failed"`
}

type importSkillsResultJSON struct {
	Items   []importItemResultJSON `json:"items"`
	Summary importSummaryJSON      `json:"summary"`
}

func newImportSkillsResultJSON(r *app.ImportSkillsResult) importSkillsResultJSON {
	out := importSkillsResultJSON{
		Items: make([]importItemResultJSON, 0, len(r.Items)),
		Summary: importSummaryJSON{
			Total: r.Summary.Total, Imported: r.Summary.Imported,
			AlreadyImported: r.Summary.AlreadyImported, SkippedConflict: r.Summary.SkippedConflict,
			Replaced: r.Summary.Replaced, Failed: r.Summary.Failed,
		},
	}
	for _, it := range r.Items {
		item := importItemResultJSON{
			Status: string(it.Status), RelativeDir: it.RelativeDir,
			RequestedSlug: it.RequestedSlug, Slug: it.Slug, SkillID: it.SkillID,
			Code: it.ErrorCode, Message: it.ErrorMessage,
		}
		if it.Replaces != nil {
			item.Replaces = &importReplacesInfoJSON{
				SkillID: it.Replaces.ID, Slug: it.Replaces.Slug, Name: it.Replaces.Name,
			}
		}
		if it.Impact != nil {
			item.Impact = &importImpactJSON{
				Groups:  make([]importImpactGroupJSON, 0, len(it.Impact.Groups)),
				Targets: make([]importImpactTargetJSON, 0, len(it.Impact.Targets)),
			}
			for _, g := range it.Impact.Groups {
				item.Impact.Groups = append(item.Impact.Groups, importImpactGroupJSON{ID: g.ID, Name: g.Name})
			}
			for _, tg := range it.Impact.Targets {
				t := importImpactTargetJSON{ID: tg.ID, Name: tg.Name, Direct: tg.Direct, Groups: []importImpactGroupJSON{}}
				for _, g := range tg.Groups {
					t.Groups = append(t.Groups, importImpactGroupJSON{ID: g.ID, Name: g.Name})
				}
				item.Impact.Targets = append(item.Impact.Targets, t)
			}
		}
		out.Items = append(out.Items, item)
	}
	return out
}

func (s *Server) handleImportSkills(w http.ResponseWriter, r *http.Request) {
	a, ok := s.app(w, r)
	if !ok {
		return
	}
	var req importSkillsRequest
	if err := decodeObject(r, &req); err != nil {
		emitError(w, codeBadRequest, "invalid JSON body", http.StatusBadRequest)
		return
	}
	in := app.ImportSkillsInput{SourceID: req.SourceID, All: req.All, AllowLarge: req.AllowLarge}
	for _, sel := range req.Selectors {
		in.Selectors = append(in.Selectors, app.ImportSelector{
			RelativeDir: sel.RelativeDir, Name: sel.Name, Slug: sel.Slug, Replace: sel.Replace,
		})
	}
	result, err := a.ImportSkills(r.Context(), in)
	if err != nil {
		writeAppError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, newImportSkillsResultJSON(result))
}
