package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"path/filepath"
	"testing"
)

// TestRoutesResolveNameSlugAndURLEncoding verifies that detail and action
// routes accept numeric IDs, operator names/slugs, and URL-encoded names,
// while unknown names still return 404 not_found.
func TestRoutesResolveNameSlugAndURLEncoding(t *testing.T) {
	home, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Setenv("HOME", home)

	ts := readyServer(t, nil)
	root := t.TempDir()
	writeAPISkill(t, root, "alpha")

	// Source with space in name
	resp := ts.do(t, "POST", "/api/v1/sources", fmt.Sprintf(`{"kind":"local","location":%q,"name":"my source"}`, root), "application/json", "", "")
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create source: %d %s", resp.StatusCode, readBody(t, resp))
	}
	var src sourceJSON
	if err := json.Unmarshal([]byte(readBody(t, resp)), &src); err != nil {
		t.Fatal(err)
	}
	encodedSrc := url.PathEscape("my source")
	resp = ts.do(t, "GET", "/api/v1/sources/"+encodedSrc, "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("GET source by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	resp = ts.do(t, "POST", "/api/v1/sources/"+encodedSrc+"/check", `{}`, "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("POST source check by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	// Import skill and access by slug
	resp = ts.do(t, "POST", "/api/v1/skills/import", fmt.Sprintf(`{"source_id":%d,"all":true}`, src.ID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("import: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	resp = ts.do(t, "GET", "/api/v1/skills/alpha", "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("GET skill by slug: %d %s", resp.StatusCode, readBody(t, resp))
	}
	var sk skillJSON
	if err := json.Unmarshal([]byte(readBody(t, resp)), &sk); err != nil {
		t.Fatal(err)
	}
	if sk.Slug != "alpha" || len(sk.Actions) == 0 {
		t.Fatalf("skill by slug: %+v", sk)
	}
	resp = ts.do(t, "GET", "/api/v1/skills/alpha/content", "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("GET skill content by slug: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	resp = ts.do(t, "POST", "/api/v1/skills/alpha/check", `{}`, "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("POST skill check by slug: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	// Group with space in name
	resp = ts.do(t, "POST", "/api/v1/groups", `{"name":"core team"}`, "application/json", "", "")
	if resp.StatusCode != http.StatusCreated {
		t.Fatalf("create group: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	encodedGroup := url.PathEscape("core team")
	resp = ts.do(t, "GET", "/api/v1/groups/"+encodedGroup, "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("GET group by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	resp = ts.do(t, "POST", "/api/v1/groups/"+encodedGroup+"/members", fmt.Sprintf(`{"skill_ids":[%d]}`, sk.ID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("add group member by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	resp = ts.do(t, "DELETE", "/api/v1/groups/"+encodedGroup+"/members/alpha", "", "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("remove group member by encoded name + slug: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	// Target with space in name
	resp = ts.do(t, "POST", "/api/v1/targets", `{"path":"~/skills","name":"my target"}`, "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("register target: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	encodedTarget := url.PathEscape("my target")
	resp = ts.do(t, "GET", "/api/v1/targets/"+encodedTarget, "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("GET target by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	resp = ts.do(t, "POST", "/api/v1/targets/"+encodedTarget+"/inspect", `{}`, "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("inspect target by encoded name: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	// Names containing literal %XX or + must not be double-decoded or mangled.
	for _, tc := range []struct {
		dir    string
		name   string
		rawSeg string
	}{
		{"pct-space", "a b", "a%20b"},
		{"pct-literal", "a%20b", "a%2520b"},
		{"pct-cov", "100% coverage", "100%25%20coverage"},
		{"plus-rawpath", "a+b", "a%2Bb"},
	} {
		resp := ts.do(t, "POST", "/api/v1/targets", fmt.Sprintf(`{"path":"~/%s","name":%q}`, tc.dir, tc.name), "application/json", "", "")
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("register %q: %d %s", tc.name, resp.StatusCode, readBody(t, resp))
		}
		resp.Body.Close()
	}
	for _, tc := range []struct {
		name   string
		rawSeg string
	}{
		{"a b", "a%20b"},
		{"a%20b", "a%2520b"},
		{"100% coverage", "100%25%20coverage"},
		{"a+b", "a%2Bb"},
	} {
		resp := ts.do(t, "GET", "/api/v1/targets/"+tc.rawSeg, "", "", "", "")
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("GET target %q via %q: %d %s", tc.name, tc.rawSeg, resp.StatusCode, readBody(t, resp))
		}
		got := decodeTargetView(t, readBody(t, resp))
		if got.Name != tc.name {
			t.Fatalf("GET target via %q: got name %q, want %q", tc.rawSeg, got.Name, tc.name)
		}
	}

	// Unknown names return 404 not_found
	for _, path := range []string{
		"/api/v1/sources/missing%20src",
		"/api/v1/skills/missing-slug",
		"/api/v1/groups/missing%20grp",
		"/api/v1/targets/missing%20tgt",
	} {
		resp := ts.do(t, "GET", path, "", "", "", "")
		if resp.StatusCode != http.StatusNotFound {
			t.Errorf("GET %s: got %d, want 404", path, resp.StatusCode)
			continue
		}
		if env := decodeError(t, readBody(t, resp)); env.Error.Code != "not_found" {
			t.Errorf("GET %s: got code %q, want not_found", path, env.Error.Code)
		}
	}
}

// TestBatchAssignmentsAndLinksREST verifies batch assignment creation/deletion,
// batch link/unlink, target last_result updates, and strict JSON decoding.
func TestBatchAssignmentsAndLinksREST(t *testing.T) {
	home, err := filepath.EvalSymlinks(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Setenv("HOME", home)

	ts := readyServer(t, nil)
	root := t.TempDir()
	writeAPISkill(t, root, "alpha")
	writeAPISkill(t, root, "beta")
	srcID := addAPISource(t, ts, root, "local")
	resp := ts.do(t, "POST", "/api/v1/skills/import", fmt.Sprintf(`{"source_id":%d,"all":true}`, srcID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("import: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()
	skills := decodeSkillList(t, readBodyOf(t, ts, "/api/v1/skills"))
	alphaID, betaID := skills[0].ID, skills[1].ID

	resp = ts.do(t, "POST", "/api/v1/targets", `{"path":"~/skills","name":"batch-target"}`, "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("register target: %d %s", resp.StatusCode, readBody(t, resp))
	}
	tv := decodeTargetView(t, readBody(t, resp))

	// Batch assign two skills
	resp = ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/assignments/batch", tv.ID),
		fmt.Sprintf(`{"kind":"skill","skill_ids":[%d,%d]}`, alphaID, betaID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("batch assign: %d %s", resp.StatusCode, readBody(t, resp))
	}
	tv = decodeTargetView(t, readBody(t, resp))
	if len(tv.DirectSkills) != 2 || len(tv.DesiredSkills) != 2 {
		t.Fatalf("batch assigned view: %+v", tv)
	}

	// Batch link both skills using skill_ids
	resp = ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/link", tv.ID),
		fmt.Sprintf(`{"skill_ids":[%d,%d]}`, alphaID, betaID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("batch link: %d %s", resp.StatusCode, readBody(t, resp))
	}
	st := decodeDistributionStatus(t, readBody(t, resp))
	if st.LastResult != "succeeded" || len(st.Items) != 2 {
		t.Fatalf("batch link status: %+v", st)
	}
	for _, it := range st.Items {
		if it.Observed != "linked" || !it.Managed {
			t.Fatalf("item not linked: %+v", it)
		}
	}

	// Target list reflects last_result; Target detail keeps top-level last_result empty
	var list struct {
		Items []targetJSON `json:"items"`
	}
	if err := json.Unmarshal([]byte(readBodyOf(t, ts, "/api/v1/targets")), &list); err != nil {
		t.Fatal(err)
	}
	if len(list.Items) != 1 || list.Items[0].LastResult != "succeeded" {
		t.Fatalf("list last_result after link: %+v", list.Items)
	}
	detail := decodeTargetView(t, readBodyOf(t, ts, fmt.Sprintf("/api/v1/targets/%d", tv.ID)))
	if detail.LastResult != "" || detail.Distribution == nil || detail.Distribution.LastResult != "succeeded" {
		t.Fatalf("detail last_result mismatch: %+v", detail)
	}

	// Unassign beta (leaving orphan link), then unlink both alpha (desired) and beta (orphan)
	betaAssignID := int64(0)
	var allAssignIDs []int64
	for _, a := range tv.DirectSkills {
		allAssignIDs = append(allAssignIDs, a.ID)
		if a.Skill != nil && a.Skill.ID == betaID {
			betaAssignID = a.ID
		}
	}
	resp = ts.do(t, "DELETE", fmt.Sprintf("/api/v1/targets/%d/assignments", tv.ID),
		fmt.Sprintf(`{"assignment_ids":[%d]}`, betaAssignID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("batch delete assignment: %d %s", resp.StatusCode, readBody(t, resp))
	}
	tv = decodeTargetView(t, readBody(t, resp))
	if len(tv.DirectSkills) != 1 {
		t.Fatalf("after batch delete: %+v", tv.DirectSkills)
	}

	resp = ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/unlink", tv.ID),
		fmt.Sprintf(`{"skill_ids":[%d,%d]}`, alphaID, betaID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("batch unlink including orphan: %d %s", resp.StatusCode, readBody(t, resp))
	}
	st = decodeDistributionStatus(t, readBody(t, resp))
	if len(st.Items) != 1 || st.Items[0].Slug != "alpha" || st.Items[0].Observed != "missing" {
		t.Fatalf("status after unlinking alpha + orphan beta: %+v", st.Items)
	}

	// Single skill_id still works on /link
	resp = ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/link", tv.ID),
		fmt.Sprintf(`{"skill_id":%d}`, alphaID), "application/json", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("single skill_id link: %d %s", resp.StatusCode, readBody(t, resp))
	}
	resp.Body.Close()

	// Strict JSON decoding on /inspect and /setup rejects null / array / unknown fields
	for _, bad := range []string{`null`, `[]`, `{"extra":1}`, ``} {
		resp := ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/inspect", tv.ID), bad, "application/json", "", "")
		if resp.StatusCode != http.StatusBadRequest {
			t.Errorf("inspect %q: got %d, want 400", bad, resp.StatusCode)
		}
		resp.Body.Close()
	}
	resp = ts.do(t, "POST", "/api/v1/sources", `null`, "application/json", "", "")
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("sources null: got %d, want 400", resp.StatusCode)
	}
	resp.Body.Close()

	// Providing both skill_id and skill_ids is rejected
	resp = ts.do(t, "POST", fmt.Sprintf("/api/v1/targets/%d/link", tv.ID),
		fmt.Sprintf(`{"skill_id":%d,"skill_ids":[%d]}`, alphaID, alphaID), "application/json", "", "")
	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("both skill_id and skill_ids: got %d, want 400", resp.StatusCode)
	}
	resp.Body.Close()
	_ = allAssignIDs
}
