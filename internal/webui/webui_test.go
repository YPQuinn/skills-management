package webui

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const rootMarker = `<div id="root">`

func request(t *testing.T, method, path string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, nil)
	rec := httptest.NewRecorder()
	Handler(rec, req)
	return rec
}

func TestServesExactEmbeddedFiles(t *testing.T) {
	rec := request(t, "GET", "/")
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /: got %d", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); !strings.HasPrefix(ct, "text/html") {
		t.Fatalf("GET / content type: got %q", ct)
	}
	if !strings.Contains(rec.Body.String(), rootMarker) {
		t.Fatalf("GET / did not return the SPA shell")
	}

	rec = request(t, "GET", "/index.html")
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), rootMarker) {
		t.Fatalf("GET /index.html: got %d", rec.Code)
	}

	rec = request(t, "GET", "/favicon.svg")
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /favicon.svg: got %d", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); !strings.Contains(ct, "image/svg+xml") {
		t.Fatalf("favicon content type: got %q", ct)
	}

	// a hashed asset referenced from index.html must be served exactly
	rec = request(t, "GET", "/")
	html := rec.Body.String()
	start := strings.Index(html, `src="`)
	if start < 0 {
		t.Fatal("index.html has no script src")
	}
	asset := html[start+len(`src="`) : strings.Index(html[start+len(`src="`):], `"`)+start+len(`src="`)]
	rec = request(t, "GET", asset)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET %s: got %d", asset, rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); !strings.Contains(ct, "javascript") {
		t.Fatalf("asset content type: got %q", ct)
	}
}

func TestClientRouteFallback(t *testing.T) {
	for _, path := range []string{"/setup", "/skills", "/skills/example-skill", "/targets/editor"} {
		rec := request(t, "GET", path)
		if rec.Code != http.StatusOK {
			t.Errorf("GET %s: got %d, want 200", path, rec.Code)
			continue
		}
		if !strings.Contains(rec.Body.String(), rootMarker) {
			t.Errorf("GET %s did not fall back to the SPA shell", path)
		}
	}

	rec := request(t, "HEAD", "/skills/example-skill")
	if rec.Code != http.StatusOK {
		t.Fatalf("HEAD deep link: got %d", rec.Code)
	}
	if rec.Body.Len() != 0 {
		t.Fatalf("HEAD returned a body (%d bytes)", rec.Body.Len())
	}
}

func TestTrailingSlashClientRoutes(t *testing.T) {
	for _, path := range []string{"/setup/", "/skills/", "/skills/example-skill/", "/targets/editor/"} {
		rec := request(t, "GET", path)
		if rec.Code != http.StatusOK {
			t.Errorf("GET %s: got %d, want 200", path, rec.Code)
			continue
		}
		if !strings.Contains(rec.Body.String(), rootMarker) {
			t.Errorf("GET %s did not fall back to the SPA shell", path)
		}
	}

	rec := request(t, "HEAD", "/skills/example-skill/")
	if rec.Code != http.StatusOK {
		t.Fatalf("HEAD trailing-slash deep link: got %d", rec.Code)
	}
	if rec.Body.Len() != 0 {
		t.Fatalf("HEAD returned a body (%d bytes)", rec.Body.Len())
	}
}

func TestNeverReceivesSPA(t *testing.T) {
	cases := []struct {
		method, path string
		wantStatus   int
	}{
		{"GET", "/assets/missing.js", http.StatusNotFound},
		{"GET", "/assets/missing.css", http.StatusNotFound},
		{"GET", "/assets/noext", http.StatusNotFound},
		{"GET", "/missing.js", http.StatusNotFound},
		{"GET", "/missing.js/", http.StatusNotFound},
		{"GET", "/index.html/", http.StatusNotFound},
		{"GET", "/favicon.svg/", http.StatusNotFound},
		{"GET", "/styles.old.css", http.StatusNotFound},
		{"GET", "/api/v1/unknown", http.StatusNotFound},
		{"GET", "/api/v1/unknown/", http.StatusNotFound},
		{"GET", "/api/unknown", http.StatusNotFound},
		{"GET", "/api", http.StatusNotFound},
		{"GET", "/assets", http.StatusNotFound},
		{"GET", "/assets/", http.StatusNotFound},
		{"POST", "/", http.StatusMethodNotAllowed},
		{"PUT", "/skills", http.StatusMethodNotAllowed},
		{"DELETE", "/setup", http.StatusMethodNotAllowed},
		{"POST", "/skills/", http.StatusMethodNotAllowed},
	}
	for _, c := range cases {
		rec := request(t, c.method, c.path)
		if rec.Code != c.wantStatus {
			t.Errorf("%s %s: got %d, want %d", c.method, c.path, rec.Code, c.wantStatus)
			continue
		}
		if strings.Contains(rec.Body.String(), rootMarker) {
			t.Errorf("%s %s received the SPA shell", c.method, c.path)
		}
	}

	rec := request(t, "POST", "/")
	if allow := rec.Header().Get("Allow"); allow != "GET, HEAD" {
		t.Errorf("POST / Allow header: got %q", allow)
	}
}

func TestInvalidPathNeverServesSPA(t *testing.T) {
	req := httptest.NewRequest("GET", "/../secret", nil)
	rec := httptest.NewRecorder()
	Handler(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("GET /../secret: got %d, want 404", rec.Code)
	}
	if strings.Contains(rec.Body.String(), rootMarker) {
		t.Fatal("traversal path received the SPA shell")
	}
}

func TestBodyIsShellNotFileListing(t *testing.T) {
	rec := request(t, "GET", "/assets")
	body, err := io.ReadAll(rec.Body)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(body), "index-") {
		t.Fatal("directory request leaked a file listing")
	}
}

func TestCacheControlAndNotModified(t *testing.T) {
	// Root HTML and SPA deep links get no-cache and support 304 via Last-Modified.
	rec := request(t, "GET", "/")
	if got := rec.Header().Get("Cache-Control"); got != "no-cache" {
		t.Fatalf("GET / Cache-Control: got %q, want no-cache", got)
	}
	lm := rec.Header().Get("Last-Modified")
	if lm == "" {
		t.Fatal("GET / missing Last-Modified header")
	}
	req304 := httptest.NewRequest("GET", "/skills/alpha", nil)
	req304.Header.Set("If-Modified-Since", lm)
	rec304 := httptest.NewRecorder()
	Handler(rec304, req304)
	if rec304.Code != http.StatusNotModified {
		t.Fatalf("SPA deep link If-Modified-Since: got %d, want 304", rec304.Code)
	}
	if rec304.Body.Len() != 0 {
		t.Fatalf("304 returned body (%d bytes)", rec304.Body.Len())
	}
	if got := rec304.Header().Get("Cache-Control"); got != "no-cache" {
		t.Fatalf("304 SPA Cache-Control: got %q, want no-cache", got)
	}

	// Hashed asset under assets/ gets immutable long-lived Cache-Control and 304.
	html := rec.Body.String()
	start := strings.Index(html, `src="`)
	if start < 0 {
		t.Fatal("index.html has no script src")
	}
	asset := html[start+len(`src="`) : strings.Index(html[start+len(`src="`):], `"`)+start+len(`src="`)]
	assetRec := request(t, "GET", asset)
	if got := assetRec.Header().Get("Cache-Control"); got != "public, max-age=31536000, immutable" {
		t.Fatalf("GET %s Cache-Control: got %q", asset, got)
	}
	assetLM := assetRec.Header().Get("Last-Modified")
	assetReq304 := httptest.NewRequest("GET", asset, nil)
	assetReq304.Header.Set("If-Modified-Since", assetLM)
	assetRec304 := httptest.NewRecorder()
	Handler(assetRec304, assetReq304)
	if assetRec304.Code != http.StatusNotModified {
		t.Fatalf("GET %s If-Modified-Since: got %d, want 304", asset, assetRec304.Code)
	}
	if got := assetRec304.Header().Get("Cache-Control"); got != "public, max-age=31536000, immutable" {
		t.Fatalf("304 asset Cache-Control: got %q", got)
	}
}
