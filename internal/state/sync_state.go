package state

import (
	"database/sql"
	"fmt"
	"time"
)

// SyncOutcome is the persisted latest synchronization outcome of one Skill
// (decision 05): the action, result, start and completion times, before and
// after content digests, the observed Source revision, and the failure or
// block detail.
type SyncOutcome struct {
	Action       string
	Result       string
	StartedAt    time.Time
	CompletedAt  time.Time
	BeforeDigest string
	AfterDigest  string
	Revision     string
	Error        string
}

// UpdateSyncStatus persists one Skill's evaluated Sync Status relationship:
// the status, its staleness, and the evaluation time.
func UpdateSyncStatus(db *sql.DB, skillID int64, status string, stale bool, checkedAt time.Time) error {
	res, err := db.Exec(`UPDATE skills SET
		sync_status = ?, sync_stale = ?, sync_checked_at = ?, updated_at = ?
		WHERE id = ?`,
		status, boolInt(stale), timeToSQL(&checkedAt), timeToSQL(&checkedAt), skillID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("updating sync status of Skill %d: no matching row", skillID)
	}
	return nil
}

// UpdateSyncOutcome persists the latest synchronization outcome of one
// Skill.
func UpdateSyncOutcome(db *sql.DB, skillID int64, o SyncOutcome) error {
	res, err := db.Exec(`UPDATE skills SET
		last_sync_action = ?, last_sync_result = ?,
		last_sync_started_at = ?, last_sync_completed_at = ?,
		last_sync_before_digest = ?, last_sync_after_digest = ?,
		last_sync_revision = ?, last_sync_error = ?
		WHERE id = ?`,
		o.Action, o.Result,
		timeToSQL(&o.StartedAt), timeToSQL(&o.CompletedAt),
		o.BeforeDigest, o.AfterDigest, o.Revision, o.Error, skillID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("updating sync outcome of Skill %d: no matching row", skillID)
	}
	return nil
}

// ListSkillsBySource returns every Skill bound to one Source, ordered by
// slug, each with its Binding and Source name.
func ListSkillsBySource(db *sql.DB, sourceID int64) ([]SkillDetail, error) {
	rows, err := db.Query(`SELECT `+skillDetailSelect+` `+skillDetailFrom+`
		WHERE b.source_id = ? ORDER BY s.slug, s.id`, sourceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []SkillDetail
	for rows.Next() {
		d, err := scanSkillDetail(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, *d)
	}
	return out, rows.Err()
}

func boolInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

func nowUTC() *time.Time {
	now := time.Now().UTC()
	return &now
}
