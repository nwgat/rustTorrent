// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import {
  browseBasePath,
  collectSeriesSuggestions,
  loadSeriesDefaults,
  saveSeriesDefaults,
} from "./rssSeriesPrefs.ts";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value));
    },
  };
}

test("loadSeriesDefaults returns empty defaults when unset or corrupt", () => {
  const store = memoryStorage();
  assert.deepEqual(loadSeriesDefaults(store), {
    quality: "",
    releaseGroup: "",
    destinationPath: "",
  });

  store.setItem("rtbit.rss.seriesDefaults", "{not-json");
  assert.deepEqual(loadSeriesDefaults(store), {
    quality: "",
    releaseGroup: "",
    destinationPath: "",
  });
});

test("saveSeriesDefaults persists trimmed non-empty values and preserves prior ones", () => {
  const store = memoryStorage();
  saveSeriesDefaults(
    { quality: " 1080p ", releaseGroup: " GroupA ", destinationPath: "/tv/{show}" },
    store,
  );
  assert.deepEqual(loadSeriesDefaults(store), {
    quality: "1080p",
    releaseGroup: "GroupA",
    destinationPath: "/tv/{show}",
  });

  // Saving empty values keeps the previously remembered defaults.
  saveSeriesDefaults({ quality: "", releaseGroup: "   " }, store);
  assert.deepEqual(loadSeriesDefaults(store), {
    quality: "1080p",
    releaseGroup: "GroupA",
    destinationPath: "/tv/{show}",
  });
});

test("collectSeriesSuggestions deduplicates case-insensitively and preserves order", () => {
  assert.deepEqual(
    collectSeriesSuggestions(
      ["groupa", "GroupB", null, "  ", "1080P"],
      ["2160p", "1080p"],
    ),
    ["2160p", "1080p", "groupa", "GroupB"],
  );
});

test("browseBasePath strips template placeholder segments", () => {
  assert.equal(browseBasePath(""), "");
  assert.equal(browseBasePath("/media/tv"), "/media/tv");
  assert.equal(browseBasePath("/media/tv/{show}/season {season}/"), "/media/tv");
  assert.equal(browseBasePath("/{show}"), "/");
  assert.equal(browseBasePath("{show}"), "");
});
