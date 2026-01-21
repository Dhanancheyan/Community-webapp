export default function Navbar() {
  return (
    <div className="sticky top-0 bg-neutral-950 border-b border-neutral-800">
      <div className="max-w-xl mx-auto p-4 font-semibold flex gap-4">
        <a href="/feed" className="text-neutral-400 hover:text-white">Feed</a>
        <a href="/chat" className="text-neutral-400 hover:text-white">Chat</a>
        <a href="/marketplace" className="text-neutral-400 hover:text-white">Market</a>
      </div>
    </div>
  );
}

