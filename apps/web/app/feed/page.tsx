import Navbar from "../components/Navbar";

export default function FeedPage() {
  const posts = [
    {
      id: 1,
      user: "Alice",
      content: "Building my own social app 🚀",
    },
    {
      id: 2,
      user: "Bob",
      content: "Docker + Next.js = ❤️",
    },
  ];

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <div className="max-w-xl mx-auto p-4 space-y-6">
<Navbar />
        <h1 className="text-2xl font-bold">Feed</h1>

        {posts.map((post) => (
          <div
            key={post.id}
            className="rounded-xl bg-neutral-900 p-4 space-y-2"
          >
            <div className="font-semibold">{post.user}</div>
            <div className="text-neutral-300">{post.content}</div>

            <div className="flex gap-6 text-sm text-neutral-400 pt-2">
              <button className="hover:text-white">Like</button>
              <button className="hover:text-white">Comment</button>
              <button className="hover:text-white">Share</button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
