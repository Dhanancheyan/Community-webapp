import Navbar from "../components/Navbar";

export default function ChatPage() {
  const messages = [
    { id: 1, text: "Hey! 👋", fromMe: false },
    { id: 2, text: "Hi! Building the chat UI now 😄", fromMe: true },
    { id: 3, text: "Looks clean already!", fromMe: false },
  ];

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex flex-col">
      <Navbar />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 max-w-xl mx-auto w-full">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-[75%] rounded-xl px-4 py-2 text-sm
              ${
                msg.fromMe
                  ? "ml-auto bg-blue-600 text-white"
                  : "mr-auto bg-neutral-800 text-neutral-200"
              }`}
          >
            {msg.text}
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="border-t border-neutral-800 p-4">
        <div className="max-w-xl mx-auto flex gap-2">
          <input
            placeholder="Type a message…"
            className="flex-1 rounded-xl bg-neutral-900 px-4 py-2 text-sm outline-none"
          />
          <button className="rounded-xl bg-blue-600 px-4 text-sm font-semibold">
            Send
          </button>
        </div>
      </div>
    </main>
  );
}
