"use client";

import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { useVisibility } from "../components/VisibilityContext";

type Comment = {
  id: string;
  name: string;
  content: string;
  created_at: string;
};

type Post = {
  id: string;
  name: string;
  content: string;
  comments: Comment[];
  likes: number;
  liked: boolean;
  images: string[];
  created_at: string;
};

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState("");
  const [imageInput, setImageInput] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [time, setTime] = useState("all");
  const [advanced, setAdvanced] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const { showIds, showTimestamps } = useVisibility();

  const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'>" +
        "<rect width='100%' height='100%' fill='#1f2937'/>" +
        "<text x='50%' y='50%' fill='#e5e7eb' font-size='20' text-anchor='middle' dominant-baseline='middle'>Image</text>" +
        "</svg>"
    );

  function formatDate(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    async function loadFeed() {
      const params = new URLSearchParams({
        search,
        sort,
        time,
      });
      if (advanced && start) params.set("start", start);
      if (advanced && end) params.set("end", end);

      const res = await fetch(
        `http://localhost:4000/posts?${params.toString()}`,
        {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        }
      );

      const postsData = await res.json();

      const withComments = await Promise.all(
        postsData.map(async (post: any) => {
          const cRes = await fetch(
            `http://localhost:4000/posts/${post.id}/comments`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const comments = await cRes.json();
          return { ...post, comments };
        })
      );

      setPosts(withComments);
    }

    loadFeed();
  }, [search, sort, time, advanced, start, end]);

  async function createPost() {
    if (!newPost.trim()) return;
    if (posting) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    setPosting(true);
    await fetch("http://localhost:4000/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        content: newPost,
        images: Array.from(new Set(postImages)),
      }),
    });

    setNewPost("");
    setPostImages([]);
    setImageInput("");
    setPosting(false);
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
      setPostImages((prev) => Array.from(new Set([...prev, ...clean])));
    } catch {
      // ignore
    } finally {
      e.target.value = "";
    }
  }

  async function addComment(postId: string, content: string) {
    const token = localStorage.getItem("token");
    if (!token) return;

    await fetch(`http://localhost:4000/posts/${postId}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    });

    location.reload();
  }

  async function toggleLike(postId: string) {
    const token = localStorage.getItem("token");
    if (!token) return;

    await fetch(`http://localhost:4000/posts/${postId}/like`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    location.reload();
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-xl mx-auto p-4 space-y-6">
          <div className="flex flex-col gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts..."
              className="w-full bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
              >
                <option value="recent">Most recent</option>
                <option value="oldest">Oldest</option>
                <option value="likes">Most liked</option>
              </select>
              <select
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
              >
                <option value="all">All time</option>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
              <button
                className="bg-neutral-800 px-3 py-2 rounded-lg text-sm"
                onClick={() => setAdvanced((v) => !v)}
              >
                {advanced ? "Hide" : "Advanced"} dates
              </button>
            </div>
            {advanced && (
              <div className="flex flex-wrap gap-2">
                <input
                  type="datetime-local"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
                />
                <input
                  type="datetime-local"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
            )}
          </div>
          <div className="bg-neutral-900 rounded-xl p-4 space-y-3">
            <textarea
              placeholder="What's on your mind?"
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              rows={3}
              className="w-full bg-neutral-800 rounded-lg p-3 text-sm outline-none resize-none"
            />

            <div className="space-y-2">
              <div className="text-xs text-neutral-400">
                Add image URLs (comma separated)
              </div>
              <div className="flex gap-2">
                <input
                  value={imageInput}
                  onChange={(e) => setImageInput(e.target.value)}
                  placeholder="https://... , https://..."
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
                <button
                  className="bg-neutral-700 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const urls = imageInput
                      .split(",")
                      .map((url) => url.trim())
                      .filter((url) => url.length > 0);
                    if (urls.length === 0) return;
                    setPostImages((prev) =>
                      Array.from(new Set([...prev, ...urls]))
                    );
                    setImageInput("");
                  }}
                >
                  Add
                </button>
              </div>
              {postImages.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {postImages.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="rounded-lg overflow-hidden border border-neutral-800 relative"
                    >
                      <img
                        src={url}
                        alt={`Post ${idx + 1}`}
                        className="h-24 w-full object-cover"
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
                      <button
                        className="absolute top-1 right-1 bg-black/60 text-xs px-2 py-0.5 rounded"
                        onClick={() =>
                          setPostImages((prev) =>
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
            </div>

            <div className="space-y-2">
              <div className="text-xs text-neutral-400">
                Upload images
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="w-full text-sm text-neutral-300"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={createPost}
                className="bg-blue-600 px-4 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-60"
                disabled={posting}
              >
                {posting ? "Posting..." : "Post"}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {posts.map((post) => (
              <div
                key={post.id}
                className="bg-neutral-900 rounded-xl p-4 space-y-3"
              >
                <div className="font-semibold">{post.name}</div>
                {showIds && (
                  <div className="text-xs text-neutral-500">
                    Post ID: {post.id}
                  </div>
                )}
                {showTimestamps && (
                  <div className="text-xs text-neutral-500">
                    Posted: {formatDate(post.created_at)}
                  </div>
                )}

                <div className="text-neutral-300 text-sm">
                  {post.content}
                </div>

                {post.images && post.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {post.images.map((url, idx) => (
                      <img
                        key={`${post.id}-img-${idx}`}
                        src={url}
                        alt={`Post image ${idx + 1}`}
                        className="h-32 w-full object-cover rounded-lg border border-neutral-800"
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
                    ))}
                  </div>
                )}

                <div className="flex gap-4 text-sm text-neutral-400">
                  <button
                    onClick={() => toggleLike(post.id)}
                    className={`hover:text-white ${
                      post.liked ? "text-blue-500" : ""
                    }`}
                  >
                    Like ({post.likes})
                  </button>
                </div>

                <div className="space-y-2 pt-2">
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className="text-sm text-neutral-300 bg-neutral-800 rounded-lg px-3 py-1"
                    >
                      {showIds && (
                        <div className="text-[10px] text-neutral-500">
                          Comment ID: {c.id}
                        </div>
                      )}
                      {showTimestamps && (
                        <div className="text-[10px] text-neutral-500">
                          {formatDate(c.created_at)}
                        </div>
                      )}
                      <span className="font-semibold">{c.name}</span>:{" "}
                      {c.content}
                    </div>
                  ))}
                </div>

                <input
                  placeholder="Write a comment..."
                  className="w-full mt-2 bg-neutral-800 rounded-lg px-3 py-1 text-sm outline-none"
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      e.currentTarget.value.trim()
                    ) {
                      addComment(post.id, e.currentTarget.value);
                      e.currentTarget.value = "";
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
