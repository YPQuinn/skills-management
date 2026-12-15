// Package webui embeds the compiled Tone UI SPA and serves it: exact embedded
// files first, SPA fallback only for missing extensionless GET/HEAD paths
// that look like client routes. Missing assets, missing paths with
// extensions, API paths, directories, and unsupported methods never receive
// the SPA shell.
package webui

import (
	"embed"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"path/filepath"
	"strings"
	"time"
)

//go:embed all:dist
var distFS embed.FS

var (
	distRoot    fs.FS
	distErr     error
	bootModTime = time.Now().UTC().Truncate(time.Second)
)

func init() {
	distRoot, distErr = fs.Sub(distFS, "dist")
}

// Handler serves the embedded SPA from the request path.
func Handler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}
	if r.URL.Path == "/api" || strings.HasPrefix(r.URL.Path, "/api/") {
		http.NotFound(w, r)
		return
	}
	if distErr != nil {
		http.Error(w, "Web UI is not built", http.StatusInternalServerError)
		return
	}

	name := strings.TrimPrefix(r.URL.Path, "/")
	if name == "" {
		name = "index.html"
	}

	// "skills/" is not a valid fs path, so trailing-slash client routes
	// would 404 before the SPA fallback. Stat the slash-stripped name so
	// "/skills/" matches "/skills", while directories ("/assets/") and
	// extension-bearing paths ("/missing.js/", "/index.html/") never
	// receive the shell.
	statName := strings.TrimSuffix(name, "/")

	info, err := fs.Stat(distRoot, statName)
	switch {
	case err == nil && !info.IsDir() && statName == name:
		serveFile(w, r, distRoot, statName)
	case err == nil: // directories and trailing-slash file paths are not client routes
		http.NotFound(w, r)
	case errors.Is(err, fs.ErrNotExist):
		if strings.HasPrefix(name, "assets/") || strings.Contains(filepath.Base(name), ".") {
			http.NotFound(w, r)
			return
		}
		serveFile(w, r, distRoot, "index.html")
	default: // invalid paths and unexpected stat failures never get the SPA
		http.NotFound(w, r)
	}
}

func serveFile(w http.ResponseWriter, r *http.Request, dist fs.FS, name string) {
	f, err := dist.Open(name)
	if err != nil {
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	defer f.Close()
	rs, ok := f.(io.ReadSeeker)
	if !ok {
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	if strings.HasPrefix(name, "assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	http.ServeContent(w, r, name, bootModTime, rs)
}
