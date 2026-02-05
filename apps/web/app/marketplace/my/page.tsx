"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import AuthGuard from "../../components/AuthGuard";
import { useVisibility } from "../../components/VisibilityContext";

type MarketItem = {
  id: number;
  name: string;
  description: string | null;
  price: string;
  image_url: string | null;
  images: string[];
  created_at: string;
};

type EditState = {
  name: string;
  description: string;
  price: string;
  images: string[];
  imageInput: string;
  saving: boolean;
  error: string;
};

export default function MyItemsPage() {
  const router = useRouter();
  const [items, setItems] = useState<MarketItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [edit, setEdit] = useState<EditState | null>(null);
  const { showIds, showTimestamps } = useVisibility();

  const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>" +
        "<rect width='100%' height='100%' fill='#1f2937'/>" +
        "<text x='50%' y='50%' fill='#e5e7eb' font-size='20' text-anchor='middle' dominant-baseline='middle'>Item</text>" +
        "</svg>"
    );

  function formatDate(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  }

  async function loadItems() {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch("http://localhost:4000/market/my-items", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setItems(data);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  function startEdit(item: MarketItem) {
    setEditingId(item.id);
    setEdit({
      name: item.name,
      description: item.description || "",
      price: String(item.price),
      images: item.images?.length
        ? item.images
        : item.image_url
        ? [item.image_url]
        : [],
      imageInput: "",
      saving: false,
      error: "",
    });
  }

  function stopEdit() {
    setEditingId(null);
    setEdit(null);
  }

  async function saveEdit(itemId: number) {
    if (!edit) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    const parsedPrice = Number(edit.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setEdit({ ...edit, error: "Enter a valid price." });
      return;
    }

    setEdit({ ...edit, saving: true, error: "" });

    const res = await fetch(
      `http://localhost:4000/market/items/${itemId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: edit.name,
          description: edit.description,
          price: parsedPrice,
          images: edit.images,
        }),
      }
    );

    if (!res.ok) {
      setEdit({
        ...edit,
        saving: false,
        error: "Failed to update item.",
      });
      return;
    }

    await loadItems();
    stopEdit();
  }

  async function deleteItem(itemId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/market/items/${itemId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (res.ok) {
      await loadItems();
    }
  }

  const hasItems = useMemo(() => items.length > 0, [items]);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-5xl mx-auto p-4 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">My Items</h1>
              <p className="text-sm text-neutral-400">
                Manage and update your marketplace listings.
              </p>
            </div>
            <button
              className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold"
              onClick={() => router.push("/marketplace/new")}
            >
              Sell New Item
            </button>
          </div>

          {!hasItems && (
            <div className="text-sm text-neutral-400">
              You haven&apos;t posted any items yet.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((item) => {
              const primaryImage =
                item.images && item.images.length > 0
                  ? item.images[0]
                  : item.image_url;
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden"
                >
                  <div className="h-48 bg-neutral-800">
                    <img
                      src={
                        primaryImage || fallbackImage
                      }
                      alt={item.name}
                      className="h-48 w-full object-cover"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (
                          img.dataset.retry !== "true" &&
                          img.src.startsWith("http://")
                        ) {
                          img.dataset.retry = "true";
                          img.src = img.src.replace(
                            "http://",
                            "https://"
                          );
                          return;
                        }
                        img.src = fallbackImage;
                      }}
                    />
                  </div>

                  <div className="p-4 space-y-3">
                    {!isEditing && (
                      <>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold">
                              {item.name}
                            </div>
                            {showIds && (
                              <div className="text-xs text-neutral-500">
                                Item ID: {item.id}
                              </div>
                            )}
                            {showTimestamps && (
                              <div className="text-xs text-neutral-500">
                                Posted: {formatDate(item.created_at)}
                              </div>
                            )}
                            {item.description && (
                              <div className="text-sm text-neutral-400">
                                {item.description}
                              </div>
                            )}
                          </div>
                          <div className="text-blue-400 font-semibold">
                            ₹{Number(item.price).toFixed(2)}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            className="bg-neutral-800 px-3 py-1.5 rounded-lg text-sm"
                            onClick={() => startEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            className="bg-red-600 px-3 py-1.5 rounded-lg text-sm"
                            onClick={() => deleteItem(item.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}

                    {isEditing && edit && (
                      <div className="space-y-3">
                        {edit.error && (
                          <div className="text-sm text-red-400">
                            {edit.error}
                          </div>
                        )}

                        <input
                          value={edit.name}
                          onChange={(e) =>
                            setEdit({
                              ...edit,
                              name: e.target.value,
                            })
                          }
                          className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                          placeholder="Name"
                        />

                        <textarea
                          value={edit.description}
                          onChange={(e) =>
                            setEdit({
                              ...edit,
                              description: e.target.value,
                            })
                          }
                          className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                          rows={3}
                          placeholder="Description"
                        />

                        <input
                          value={edit.price}
                          onChange={(e) =>
                            setEdit({
                              ...edit,
                              price: e.target.value,
                            })
                          }
                          className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                          placeholder="Price"
                        />

                        <div className="space-y-2">
                          <div className="text-sm text-neutral-400">
                            Images (comma separated)
                          </div>
                          <div className="flex gap-2">
                            <input
                              value={edit.imageInput}
                              onChange={(e) =>
                                setEdit({
                                  ...edit,
                                  imageInput: e.target.value,
                                })
                              }
                              className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                              placeholder="https://... , https://..."
                            />
                            <button
                              className="bg-neutral-700 px-3 rounded-lg text-sm"
                              onClick={() => {
                                const urls = edit.imageInput
                                  .split(",")
                                  .map((url) => url.trim())
                                  .filter((url) => url.length > 0);
                                if (urls.length === 0) return;
                                setEdit({
                                  ...edit,
                                  images: Array.from(
                                    new Set([...edit.images, ...urls])
                                  ),
                                  imageInput: "",
                                });
                              }}
                            >
                              Add
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {edit.images.map((url, idx) => (
                              <div
                                key={`${url}-${idx}`}
                                className="rounded-lg overflow-hidden border border-neutral-800 relative"
                              >
                                <img
                                  src={url}
                                  alt={`Item ${idx + 1}`}
                                  className="h-20 w-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = fallbackImage;
                                  }}
                                />
                                <button
                                  className="absolute top-1 right-1 bg-black/60 text-xs px-2 py-0.5 rounded"
                                  onClick={() =>
                                    setEdit({
                                      ...edit,
                                      images: edit.images.filter(
                                        (_, i) => i !== idx
                                      ),
                                    })
                                  }
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            className="bg-blue-600 px-3 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-60"
                            onClick={() => saveEdit(item.id)}
                            disabled={edit.saving}
                          >
                            {edit.saving ? "Saving..." : "Save"}
                          </button>
                          <button
                            className="bg-neutral-800 px-3 py-1.5 rounded-lg text-sm"
                            onClick={stopEdit}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
