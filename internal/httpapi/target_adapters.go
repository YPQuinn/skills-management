package httpapi

import (
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"skillctl/internal/target"
)

const adapterCacheTTL = 10 * time.Second

// adapterJSON is one built-in Target Adapter with its on-demand advisory
// detection result.
type adapterJSON struct {
	Key       string        `json:"key"`
	Name      string        `json:"name"`
	Detection detectionJSON `json:"detection"`
}

// detectionJSON is one adapter's advisory detection result.
type detectionJSON struct {
	Status     string   `json:"status"`
	Evidence   []string `json:"evidence"`
	DetectedAt string   `json:"detected_at"`
}

type adapterCache struct {
	mu        sync.Mutex
	key       string
	items     []adapterJSON
	expiresAt time.Time
}

func adapterCacheKey(opts target.DetectionOptions) string {
	var b strings.Builder
	b.WriteString("HOME=")
	b.WriteString(opts.Home)
	b.WriteString("\x00PATH=")
	b.WriteString(opts.PATH)
	for _, a := range target.Adapters() {
		if a.OverrideEnv == "" {
			continue
		}
		b.WriteByte('\x00')
		b.WriteString(a.OverrideEnv)
		if v, ok := os.LookupEnv(a.OverrideEnv); ok {
			b.WriteByte('=')
			b.WriteString(v)
		}
	}
	return b.String()
}

// handleListAdapters returns the built-in adapter table with short-lived
// cached advisory detection. Pass ?refresh=1 to bypass the cache.
func (s *Server) handleListAdapters(w http.ResponseWriter, r *http.Request) {
	refresh := r.URL.Query().Get("refresh") == "1" || r.URL.Query().Get("refresh") == "true"
	opts := target.DefaultDetectionOptions()
	key := adapterCacheKey(opts)
	now := time.Now()

	if !refresh {
		s.adapters.mu.Lock()
		if s.adapters.key == key && now.Before(s.adapters.expiresAt) {
			cached := s.adapters.items
			s.adapters.mu.Unlock()
			writeJSON(w, http.StatusOK, map[string]any{"items": cached, "total": len(cached)})
			return
		}
		s.adapters.mu.Unlock()
	}

	detections := target.DetectAll(opts)
	out := make([]adapterJSON, 0, len(detections))
	for _, d := range detections {
		a, _ := target.ByKey(d.Adapter)
		out = append(out, adapterJSON{
			Key:  a.Key,
			Name: a.Name,
			Detection: detectionJSON{
				Status:     string(d.Status),
				Evidence:   d.Evidence,
				DetectedAt: d.DetectedAt.UTC().Format(time.RFC3339Nano),
			},
		})
	}

	s.adapters.mu.Lock()
	s.adapters.key = key
	s.adapters.items = out
	s.adapters.expiresAt = time.Now().Add(adapterCacheTTL)
	s.adapters.mu.Unlock()

	writeJSON(w, http.StatusOK, map[string]any{"items": out, "total": len(out)})
}
