"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import AuthGuard from "../../components/AuthGuard";

export default function NewMarketItemPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200'>" +
        "<rect width='100%' height='100%' fill='#1f2937'/>" +
        "<text x='50%' y='50%' fill='#e5e7eb' font-size='16' text-anchor='middle' dominant-baseline='middle'>Image</text>" +
        "</svg>"
    );

  async function handleSubmit() {
    setError("");
    const token = localStorage.getItem("token");
    if (!token) return;

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Please enter a valid price.");
      return;
    }

    setSaving(true);
    const payloadImages =
      images.length > 0
        ? Array.from(new Set(images))
        : imageUrl.trim()
        ? [imageUrl.trim()]
        : [];

    const res = await fetch("http://localhost:4000/market/items", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: name.trim(),
        description: description.trim(),
        price: parsedPrice,
        imageUrl: imageUrl.trim(),
        images: payloadImages,
      }),
    });

    setSaving(false);

    if (!res.ok) {
      setError("Failed to create item. Please try again.");
      return;
    }

    router.push("/marketplace");
  }

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const readers = Array.from(files).map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("read"));
          reader.readAsDataURL(file);
        })
    );

    try {
      const results = await Promise.all(readers);
      const clean = results.filter((r) => r.length > 0);
      setImages((prev) => Array.from(new Set([...prev, ...clean])));
    } catch {
      setError("Failed to read one or more files.");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-2xl mx-auto p-4">
          <h1 className="text-2xl font-bold mb-4">
            Add a new listing
          </h1>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-4">
            {error && (
              <div className="text-sm text-red-400">{error}</div>
            )}

            <div className="space-y-2">
              <label className="text-sm text-neutral-300">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                placeholder="Vintage camera"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-neutral-300">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                rows={4}
                placeholder="Condition, specs, pickup options..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-neutral-300">Price</label>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                placeholder="150"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-neutral-300">
                Image URL
              </label>
                <div className="flex gap-2">
                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                    placeholder="https://... , https://..."
                  />
                  <button
                    className="bg-neutral-700 px-3 rounded-lg text-sm"
                    onClick={() => {
                    const urls = imageUrl
                      .split(",")
                      .map((url) => url.trim())
                      .filter((url) => url.length > 0);
                    if (urls.length === 0) return;
                    setImages((prev) =>
                      Array.from(new Set([...prev, ...urls]))
                    );
                    setImageUrl("");
                  }}
                >
                  Add
                </button>
                </div>
              <p className="text-xs text-neutral-500">
                Tip: Add multiple image URLs by separating with commas.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-neutral-300">
                Upload Images
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="w-full text-sm text-neutral-300"
              />
              <p className="text-xs text-neutral-500">
                Uploaded images are stored in the database.
              </p>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="rounded-xl overflow-hidden border border-neutral-800 relative"
                  >
                    <img
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="h-32 w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = fallbackImage;
                      }}
                    />
                    <button
                      className="absolute top-2 right-2 bg-black/60 text-xs px-2 py-1 rounded"
                      onClick={() =>
                        setImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                className="text-sm text-neutral-400 hover:text-white"
                onClick={() => router.push("/marketplace")}
              >
                Cancel
              </button>
              <button
                className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? "Saving..." : "Publish"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
