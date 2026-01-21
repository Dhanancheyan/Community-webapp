"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";

type Post = {
  id: number;
  author: string;
  content: string;
  likes: number;
};

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState("");

  // initial dummy feed
  useEffect(() => {
    setPosts([
      {
        id: 1,
        author: "Alice",
        content: "Building my own social app 🚀",
        likes: 3,
      },
      {
        id: 2,
        author: "Bob",
        content: "Docker + Next.js = happiness",
        likes: 5,
      },
    ]);
  }, []);

  function createPost() {
    if (!newPost.trim()) return;

    const post: Post = {
      id: Date.now(),
      author: "You",
      content: newPost,
      likes: 0,
    };

    setPosts([post, ...posts]);
    setNewPost("");
  }

  function likePost(id: number) {
    setPosts(
      posts.map((p) =>
        p.id === id ? { ...p, likes: p.likes + 1 } : p
      )
    );
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-xl mx-auto p-4 space-y-6">

          {/* Create Post */}
          <div className="bg-neutral-900 rounded-xl p-4 space-y-3">
            <textarea
              placeholder="What’s on your mind?"
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              className="w-full bg-neutral-800 rounded-lg p-3 text-sm outline-none resize-none"
              rows={3}
            />
            <div className="flex justify-end">
              <button
                onClick={createPost}
                className="bg-blue-600 px-4 py-1.5 rounded-lg text-sm font-semibold"
              >
                Post
              </button>
            </div>
          </div>

          {/* Feed */}
          <div className="space-y-4">
            {posts.map((post) => (
              <div
                key={post.id}
                className="bg-neutral-900 rounded-xl p-4 space-y-2"
              >
                <div className="font-semibold">{post.author}</div>

                <div className="text-neutral-300 text-sm">
                  {post.content}
                </div>

                <div className="flex gap-4 text-sm text-neutral-400 pt-2">
                  <button
                    onClick={() => likePost(post.id)}
                    className="hover:text-white"
                  >
                    👍 Like ({post.likes})
                  </button>
                  <button className="hover:text-white">💬 Comment</button>
                  <button className="hover:text-white">↗ Share</button>
                </div>
              </div>
            ))}
          </div>

        </div>
      </main>
    </AuthGuard>
  );
}
