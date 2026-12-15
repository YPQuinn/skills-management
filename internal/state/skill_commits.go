package state

import (
	"database/sql"
	"fmt"

	"skillctl/internal/skillstore"
)

// CommitImport persists a committed import atomically: the Skill row, its
// Binding, and the operation's phase transition to 'committed' (also fixing
// the operation's Skill id) in one transaction. It returns the new Skill
// id. The operation must be the pending import intent being committed;
// replaying an already-committed or foreign operation fails instead of
// committing a Skill without a journal transition.
func CommitImport(db *sql.DB, s Skill, b Binding, opID int64) (int64, error) {
	// The accepted identity is impossible unless the new content digest
	// is identical across the Skill's Store and Baseline and the Binding;
	// the pending operation's NewDigest is matched by
	// markOperationCommittedTx. Without this, SQLite could bless content
	// the filesystem never proved.
	if s.StoreDigest == "" || s.StoreDigest != s.BaselineDigest || s.StoreDigest != b.Digest {
		return 0, fmt.Errorf("CommitImport %q: impossible accepted identity: store %q, baseline %q, binding %q",
			s.Slug, s.StoreDigest, s.BaselineDigest, b.Digest)
	}
	tx, err := db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	id, err := insertSkillTx(tx, s)
	if err != nil {
		return 0, err
	}
	if err := markAcceptedTx(tx, id); err != nil {
		return 0, err
	}
	if err := insertBindingTx(tx, id, b); err != nil {
		return 0, err
	}
	expected := skillstore.Operation{
		ID: opID, Slug: s.Slug, Kind: skillstore.KindImport, NewDigest: s.StoreDigest,
	}
	if err := markOperationCommittedTx(tx, expected, id); err != nil {
		return 0, err
	}
	return id, tx.Commit()
}

// CommitReplace persists a committed replace atomically: the Skill and
// Binding updates, the previous-snapshot metadata, and the operation's
// phase transition in one transaction. The Skill update is a
// compare-and-set that retains the immutable slug, the Binding update must
// affect exactly the one existing Binding, and the operation must be the
// pending replace intent being committed.
func CommitReplace(db *sql.DB, s Skill, b Binding, opID int64) error {
	return commitSyncReplace(db, s, b, opID, SnapshotReasonReplace, true)
}

// CommitSyncReplace is CommitReplace with the snapshot reason of one
// synchronization action (sync or accept_source) instead of an explicit
// Replace. A synchronization replace journals the live digest it actually
// displaced, so the operation's OldDigest may legitimately differ from the
// persisted Store digest after local Store edits; the UPDATE below still
// compare-and-sets on the persisted digest so a concurrent commit is never
// overwritten.
func CommitSyncReplace(db *sql.DB, s Skill, b Binding, opID int64, snapshotReason string) error {
	return commitSyncReplace(db, s, b, opID, snapshotReason, false)
}

// commitSyncReplace is the shared replace commit: the accepted identity is
// impossible unless the new content digest is identical across the Skill's
// Store and Baseline and the Binding; the pending operation's NewDigest is
// matched by markOperationCommittedTx, and the operation's OldDigest must
// match the persisted Store digest before any mutation, so SQLite cannot
// bless a different transition than the filesystem journal.
func commitSyncReplace(db *sql.DB, s Skill, b Binding, opID int64, snapshotReason string, requirePersistedOld bool) error {
	if s.StoreDigest == "" || s.StoreDigest != s.BaselineDigest || s.StoreDigest != b.Digest {
		return fmt.Errorf("CommitReplace %q: impossible accepted identity: store %q, baseline %q, binding %q",
			s.Slug, s.StoreDigest, s.BaselineDigest, b.Digest)
	}
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var oldStoreDigest, oldSourceCommit string
	if err := tx.QueryRow(`SELECT s.store_digest, b.source_commit
		FROM skills s JOIN source_bindings b ON b.skill_id = s.id
		WHERE s.id = ? AND s.slug = ?`, s.ID, s.Slug).Scan(&oldStoreDigest, &oldSourceCommit); err != nil {
		return fmt.Errorf("reading Skill %d and its Source Binding: %v", s.ID, err)
	}
	var opOldDigest, opBaseline string
	if err := tx.QueryRow(`SELECT old_digest, baseline FROM store_operations WHERE id = ? AND phase = ?`,
		opID, skillstore.PhasePending).Scan(&opOldDigest, &opBaseline); err != nil {
		return fmt.Errorf("reading pending replace operation %d: %v", opID, err)
	}
	if requirePersistedOld && opOldDigest != oldStoreDigest {
		return fmt.Errorf("replacing Skill %d (%s): operation old digest %q does not match the persisted Store digest %q",
			s.ID, s.Slug, opOldDigest, oldStoreDigest)
	}
	if opBaseline != skillstore.BaselineAdvance {
		return fmt.Errorf("replacing Skill %d (%s): operation %d does not advance the Baseline", s.ID, s.Slug, opID)
	}
	res, err := tx.Exec(`UPDATE skills SET
		name = ?, description = ?, store_digest = ?, baseline_digest = ?, updated_at = ?
		WHERE id = ? AND slug = ? AND store_digest = ?`,
		s.Name, s.Description, s.StoreDigest, s.BaselineDigest,
		timeToSQL(&s.UpdatedAt), s.ID, s.Slug, oldStoreDigest)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return fmt.Errorf("replacing Skill %d (%s): no matching row or slug changed", s.ID, s.Slug)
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
		return fmt.Errorf("replacing Skill %d: Source Binding is missing", s.ID)
	}
	if err := markAcceptedTx(tx, s.ID); err != nil {
		return err
	}
	if opOldDigest != "" {
		if err := upsertSnapshotTx(tx, s.ID, opID, oldSourceCommit, snapshotReason); err != nil {
			return err
		}
	}
	expected := skillstore.Operation{
		ID: opID, SkillID: s.ID, Slug: s.Slug, Kind: skillstore.KindReplace,
		OldDigest: opOldDigest, NewDigest: s.StoreDigest,
	}
	if err := markOperationCommittedTx(tx, expected, s.ID); err != nil {
		return err
	}
	return tx.Commit()
}
