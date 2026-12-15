package httpapi

import (
	"encoding/json"
	"net/http"
	"testing"
	"time"
)

// TestAdaptersRESTPreInit pins that the adapter table with on-demand
// detection is available before initialization (the setup page uses it)
// and returns exactly the eight built-in adapters with snake_case statuses.
func TestAdaptersRESTPreInit(t *testing.T) {
	ts := startServer(t) // no setup
	resp := ts.do(t, "GET", "/api/v1/targets/adapters", "", "", "", "")
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("adapters: got %d", resp.StatusCode)
	}
	var envelope struct {
		Items []struct {
			Key       string `json:"key"`
			Name      string `json:"name"`
			Detection struct {
				Status     string   `json:"status"`
				Evidence   []string `json:"evidence"`
				DetectedAt string   `json:"detected_at"`
			} `json:"detection"`
		} `json:"items"`
		Total int `json:"total"`
	}
	if err := json.Unmarshal([]byte(readBody(t, resp)), &envelope); err != nil {
		t.Fatal(err)
	}
	if envelope.Total != 8 {
		t.Fatalf("adapter count: %d", envelope.Total)
	}
	keys := map[string]bool{}
	for _, a := range envelope.Items {
		keys[a.Key] = true
		if a.Name == "" || a.Detection.DetectedAt == "" {
			t.Fatalf("adapter %+v", a)
		}
		switch a.Key {
		case "universal":
			if a.Detection.Status != "not_applicable" {
				t.Fatalf("universal status: %s", a.Detection.Status)
			}
		default:
			switch a.Detection.Status {
			case "detected", "not_detected", "unknown":
			default:
				t.Fatalf("adapter %s status: %s", a.Key, a.Detection.Status)
			}
		}
	}
	if !keys["pi"] || !keys["claude-code"] {
		t.Fatalf("adapter keys: %v", keys)
	}
}

func TestAdaptersCacheAndRefresh(t *testing.T) {
	ts := startServer(t)
	getFirstTime := func(path string) string {
		t.Helper()
		resp := ts.do(t, "GET", path, "", "", "", "")
		if resp.StatusCode != http.StatusOK {
			t.Fatalf("GET %s: got %d", path, resp.StatusCode)
		}
		var env struct {
			Items []struct {
				Detection struct {
					DetectedAt string `json:"detected_at"`
				} `json:"detection"`
			} `json:"items"`
		}
		if err := json.Unmarshal([]byte(readBody(t, resp)), &env); err != nil {
			t.Fatal(err)
		}
		return env.Items[0].Detection.DetectedAt
	}

	first := getFirstTime("/api/v1/targets/adapters")
	time.Sleep(2 * time.Millisecond)
	second := getFirstTime("/api/v1/targets/adapters")
	if first != second {
		t.Fatalf("expected cached detection timestamp %q, got %q", first, second)
	}

	refreshed := getFirstTime("/api/v1/targets/adapters?refresh=1")
	if refreshed == first {
		t.Fatalf("expected refresh=1 to bypass cache, still got %q", refreshed)
	}

	t.Setenv("HOME", t.TempDir())
	afterEnvChange := getFirstTime("/api/v1/targets/adapters")
	if afterEnvChange == refreshed {
		t.Fatalf("expected HOME change to invalidate cache, still got %q", afterEnvChange)
	}
}
