package state

import (
	"database/sql"
	"fmt"
	"time"
)

// Skill is one committed Skill row: its unique slug, frontmatter-derived
// name and description, the canonical digest of its Store tree, the
// accepted-content digest anchoring its Synchronization Baseline, and the
// persisted synchronization comparison state and latest outcome (decision
// 05).
type Skill struct {
	ID             int64
	Slug           string
	Name           string
	Description    string
	StoreDigest    string
	BaselineDigest string
	CreatedAt      time.Time
	UpdatedAt      time.Time

	SyncStatus           string
	SyncStale            bool
	SyncCheckedAt        *time.Time
	LastSyncAction       string
	LastSyncResult       string
	LastSyncStartedAt    *time.Time
	LastSyncCompletedAt  *time.Time
	LastSyncBeforeDigest string
	LastSyncAfterDigest  string
	LastSyncRevision     string
	LastSyncError        string

	// HasPreviousSnapshot reports whether a previous-snapshot row exists,
	// so a view can decide whether Rollback is possible.
	HasPreviousSnapshot bool
}

// skillSyncColumns is the shared projection of the persisted
// synchronization state, in scan order.
const skillSyncColumns = `sync_status, sync_stale, sync_checked_at,
	last_sync_action, last_sync_result, last_sync_started_at, last_sync_completed_at,
	last_sync_before_digest, last_sync_after_digest, last_sync_revision, last_sync_error`

// skillSyncDests appends the shared synchronization-state scan destinations
// in column order and returns a parser that converts the nullable
// timestamps once the scan completed.
func skillSyncDests(s *Skill) ([]any, func() error) {
	var checkedAt, startedAt, completedAt sql.NullString
	dests := []any{&s.SyncStatus, &s.SyncStale, &checkedAt,
		&s.LastSyncAction, &s.LastSyncResult, &startedAt, &completedAt,
		&s.LastSyncBeforeDigest, &s.LastSyncAfterDigest, &s.LastSyncRevision, &s.LastSyncError}
	return dests, func() error {
		var err error
		if s.SyncCheckedAt, err = nullTime(checkedAt); err != nil {
			return err
		}
		if s.LastSyncStartedAt, err = nullTime(startedAt); err != nil {
			return err
		}
		if s.LastSyncCompletedAt, err = nullTime(completedAt); err != nil {
			return err
		}
		return nil
	}
}

// nullTime converts one scanned nullable timestamp column into a *time.Time.
func nullTime(v sql.NullString) (*time.Time, error) {
	if !v.Valid || v.String == "" {
		return nil, nil
	}
	t, err := time.Parse(time.RFC3339Nano, v.String)
	if err != nil {
		return nil, fmt.Errorf("stored timestamp %q: %v", v.String, err)
	}
	return &t, nil
}

// Binding is one Skill's Source Binding: the upstream Source entry the
// Skill was accepted from, the accepted content digest, and the observed
// Source commit at import time.
type Binding struct {
	SkillID      int64
	SourceID     int64
	RelativeDir  string
	Digest       string
	SourceCommit string
	ImportedAt   time.Time
}

// InsertSkillAndBinding persists one committed Skill and its Source Binding
// in one transaction and returns the Skill id.
func InsertSkillAndBinding(db *sql.DB, s Skill, b Binding) (int64, error) {
	tx, err := db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	id, err := insertSkillTx(tx, s)
	if err != nil {
		return 0, err
	}
	if err := insertBindingTx(tx, id, b); err != nil {
		return 0, err
	}
	return id, tx.Commit()
}

// UpdateSkillAndBinding updates one committed Skill and its Binding in one
// transaction: the replace path, where content and Binding change while
// Skill identity, slug, and relationships are retained. The update is a
// compare-and-set: exactly one existing Skill row with the same slug must
// match, so a stale update or a slug change fails instead of silently
// applying.
func UpdateSkillAndBinding(db *sql.DB, s Skill, b Binding) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	res, err := tx.Exec(`UPDATE skills SET
		name = ?, description = ?, store_digest = ?, baseline_digest = ?, updated_at = ?
		WHERE id = ? AND slug = ?`,
		s.Name, s.Description, s.StoreDigest, s.BaselineDigest,
		timeToSQL(&s.UpdatedAt), s.ID, s.Slug)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("updating Skill %d (%s): no matching row or slug changed", s.ID, s.Slug)
	}
	res, err = tx.Exec(`UPDATE source_bindings SET
		source_id = ?, relative_dir = ?, digest = ?, source_commit = ?, imported_at = ?
		WHERE skill_id = ?`,
		b.SourceID, b.RelativeDir, b.Digest, b.SourceCommit,
		timeToSQL(&b.ImportedAt), s.ID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("updating Skill %d: Source Binding is missing", s.ID)
	}
	return tx.Commit()
}

// SetSkillStoreDigest compare-and-sets one Skill's Store tree digest after a
// deliberate in-place local Store edit (for example toggling a frontmatter
// field), retaining the Baseline and Binding. Unlike an import or replace it
// journals no operation: an in-place file edit performs no tree rename, so
// its only durable record is the new content digest. The update matches on
// the slug and the previously persisted digest, so a concurrent commit is
// never silently overwritten.
func SetSkillStoreDigest(db *sql.DB, skillID int64, slug, oldDigest, newDigest string, now time.Time) error {
	res, err := db.Exec(`UPDATE skills SET store_digest = ?, updated_at = ?
		WHERE id = ? AND slug = ? AND store_digest = ?`,
		newDigest, timeToSQL(&now), skillID, slug, oldDigest)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("updating Store digest of Skill %d (%s): no matching row or digest changed", skillID, slug)
	}
	return nil
}

// GetSkillBySlug returns one committed Skill with its Binding, or
// sql.ErrNoRows when no Skill carries the slug. A Skill without a Binding
// (possible after a later Detach) returns a nil Binding.
func GetSkillBySlug(db *sql.DB, slug string) (*Skill, *Binding, error) {
	var s Skill
	var createdAt, updatedAt string
	syncDests, parseSync := skillSyncDests(&s)
	dests := append([]any{&s.ID, &s.Slug, &s.Name, &s.Description, &s.StoreDigest, &s.BaselineDigest,
		&createdAt, &updatedAt}, syncDests...)
	err := db.QueryRow(`SELECT id, slug, name, description, store_digest, baseline_digest, created_at, updated_at, `+skillSyncColumns+`
		FROM skills WHERE slug = ?`, slug).Scan(dests...)
	if err != nil {
		return nil, nil, err
	}
	if err := parseSync(); err != nil {
		return nil, nil, err
	}
	s.CreatedAt, err = time.Parse(time.RFC3339Nano, createdAt)
	if err != nil {
		return nil, nil, err
	}
	s.UpdatedAt, err = time.Parse(time.RFC3339Nano, updatedAt)
	if err != nil {
		return nil, nil, err
	}
	b, err := getBinding(db, s.ID)
	if err != nil {
		return nil, nil, err
	}
	return &s, b, nil
}

// ListSkills returns all committed Skills ordered by slug.
func ListSkills(db *sql.DB) ([]Skill, error) {
	rows, err := db.Query(`SELECT id, slug, name, description, store_digest, baseline_digest, created_at, updated_at, ` + skillSyncColumns + `
		FROM skills ORDER BY slug, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Skill
	for rows.Next() {
		var s Skill
		var createdAt, updatedAt string
		syncDests, parseSync := skillSyncDests(&s)
		dests := append([]any{&s.ID, &s.Slug, &s.Name, &s.Description, &s.StoreDigest, &s.BaselineDigest,
			&createdAt, &updatedAt}, syncDests...)
		if err := rows.Scan(dests...); err != nil {
			return nil, err
		}
		if err := parseSync(); err != nil {
			return nil, err
		}
		if s.CreatedAt, err = time.Parse(time.RFC3339Nano, createdAt); err != nil {
			return nil, err
		}
		if s.UpdatedAt, err = time.Parse(time.RFC3339Nano, updatedAt); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func insertSkillTx(tx *sql.Tx, s Skill) (int64, error) {
	res, err := tx.Exec(`INSERT INTO skills
		(slug, name, description, store_digest, baseline_digest, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)`,
		s.Slug, s.Name, s.Description, s.StoreDigest, s.BaselineDigest,
		timeToSQL(&s.CreatedAt), timeToSQL(&s.UpdatedAt))
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

// markAcceptedTx records that one acceptance (import, replace, accept
// source, or repair) just made Store, Baseline, and Source identical: the
// evaluated relationship is in_sync and fresh.
func markAcceptedTx(tx *sql.Tx, skillID int64) error {
	now := time.Now().UTC()
	_, err := tx.Exec(`UPDATE skills SET
		sync_status = ?, sync_stale = 0, sync_checked_at = ?, updated_at = ?
		WHERE id = ?`, "in_sync", timeToSQL(&now), timeToSQL(&now), skillID)
	return err
}

func insertBindingTx(tx *sql.Tx, skillID int64, b Binding) error {
	_, err := tx.Exec(`INSERT INTO source_bindings
		(skill_id, source_id, relative_dir, digest, source_commit, imported_at)
		VALUES (?, ?, ?, ?, ?, ?)`,
		skillID, b.SourceID, b.RelativeDir, b.Digest, b.SourceCommit,
		timeToSQL(&b.ImportedAt))
	return err
}

func getBinding(db *sql.DB, skillID int64) (*Binding, error) {
	var b Binding
	var importedAt string
	err := db.QueryRow(`SELECT skill_id, source_id, relative_dir, digest, source_commit, imported_at
		FROM source_bindings WHERE skill_id = ?`, skillID).
		Scan(&b.SkillID, &b.SourceID, &b.RelativeDir, &b.Digest, &b.SourceCommit, &importedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	b.ImportedAt, err = time.Parse(time.RFC3339Nano, importedAt)
	return &b, err
}
