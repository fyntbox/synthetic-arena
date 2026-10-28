"use client";

import React, { useState, useEffect } from "react";
import { Header } from "../components/ui/Header";

export default function SeedsPage() {
  const [seeds, setSeeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadText, setUploadText] = useState("");
  const [uploadSource, setUploadSource] = useState("");

  const fetchSeeds = React.useCallback(async () => {
    try {
      const res = await fetch("/api/seeds");
      const data = await res.json();
      if (data.success) {
        setSeeds(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch seeds", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSeeds();
  }, [fetchSeeds]);

  const handleUpload = async () => {
    if (!uploadText) return;
    setIsUploading(true);
    try {
      // 1. Upload Raw Data
      await fetch("/api/seeds/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: uploadSource || "manual_entry",
          content: uploadText,
        }),
      });

      // 2. Extract Seeds
      await fetch("/api/seeds/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: uploadSource || "manual_entry",
          content: uploadText,
          domain: "general",
        }),
      });

      setUploadText("");
      setUploadSource("");
      await fetchSeeds();
    } catch (error) {
      console.error("Failed to upload/extract", error);
    } finally {
      setIsUploading(false);
    }
  };

  const toggleSeed = async (id: string, currentWeight: number) => {
    const newWeight = currentWeight > 0 ? 0 : 1;
    setSeeds(seeds.map((s) => (s.id === id ? { ...s, weight: newWeight } : s)));

    // Optimistic update, but we should hit an endpoint.
    // For now we'll just implement the UI state.
    // Ideally we'd have a PUT /api/seeds/[id] route.
  };

  const deleteSeed = async (id: string) => {
    // Would call DELETE /api/seeds/[id]
    setSeeds(seeds.filter((s) => s.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-20">
        <Header />
        <div className="p-8">Loading Reality Seeds...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-16">
      <Header />
      <div className="max-w-6xl mx-auto p-8 space-y-8">
        <div>
          <h1 className="text-3xl font-semibold mb-2 text-white">
            Reality Seeds Control Center
          </h1>
          <p className="text-gray-400">
            Manage real-world behavioral data injected into simulations.
          </p>
        </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="col-span-1 bg-gray-900 rounded-[6px] p-6 border border-gray-800">
          <h2 className="text-xl font-semibold mb-4 text-white">
            Upload New Data
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Source (e.g., Interview #1)
              </label>
              <input
                type="text"
                value={uploadSource}
                onChange={(e) => setUploadSource(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-[6px] p-2 text-white"
                placeholder="Optional source..."
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Raw Content
              </label>
              <textarea
                value={uploadText}
                onChange={(e) => setUploadText(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-[6px] p-2 text-white h-32"
                placeholder="Paste interview notes, feedback, or text to extract reality seeds from..."
              />
            </div>
            <button
              onClick={handleUpload}
              disabled={isUploading || !uploadText}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2 rounded-[6px] transition-colors"
            >
              {isUploading ? "Extracting Seeds..." : "Upload & Extract Seeds"}
            </button>
          </div>
        </div>

        <div className="col-span-1 md:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold text-white">
            Extracted Seeds ({seeds.length})
          </h2>

          {seeds.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-[6px] p-8 text-center text-gray-500">
              No seeds extracted yet. Upload some data to begin.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {seeds.map((seed) => (
                <div
                  key={seed.id}
                  className={`bg-gray-900 border rounded-[6px] p-5 transition-colors ${seed.weight > 0 ? "border-gray-700" : "border-gray-800 opacity-50"}`}
                >
                  <div className="flex justify-between items-start gap-4">
                    <p className="text-white text-sm ">{seed.content}</p>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => toggleSeed(seed.id, seed.weight)}
                        className={`px-3 py-1 text-xs rounded-full font-medium ${seed.weight > 0 ? "bg-green-500/20 text-green-400" : "bg-gray-800 text-gray-400"}`}
                      >
                        {seed.weight > 0 ? "Active" : "Disabled"}
                      </button>
                      <button
                        onClick={() => deleteSeed(seed.id)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="px-2 py-1 bg-gray-800 text-gray-400 rounded text-xs font-sans">
                      Q-Score: {((seed.qualityScore || 0) * 100).toFixed(0)}%
                    </span>
                    {seed.domain && (
                      <span className="px-2 py-1 bg-blue-900/30 text-blue-400 border border-blue-800/50 rounded text-xs">
                        {seed.domain}
                      </span>
                    )}
                    {seed.tags &&
                      Object.entries(seed.tags).map(([k, v]) => (
                        <span
                          key={k}
                          className="px-2 py-1 bg-purple-900/30 text-purple-400 border border-purple-800/50 rounded text-xs"
                        >
                          {k}: {String(v)}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);
}
