"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useSearchParams } from "next/navigation";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { useVisibility } from "../components/VisibilityContext";

type User = {
  id: number;
  name: string;
  email?: string;
};

type Conversation = {
  id: number;
  name: string;
  last_message: string;
  last_at: string;
};

type Message = {
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
};

type Room = {
  id: number;
  name: string;
  created_at: string;
  created_by_admin?: boolean;
};

type RoomMessage = {
  sender_id: number;
  content: string;
  created_at: string;
};

export default function ChatPage() {
  const searchParams = useSearchParams();
  const [socket, setSocket] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<User | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>(
    []
  );
  const [rooms, setRooms] = useState<Room[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [query, setQuery] = useState("");
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [mode, setMode] = useState<"dm" | "room">("dm");

  const [dmMessages, setDmMessages] = useState<Message[]>([]);
  const [roomMessages, setRoomMessages] = useState<RoomMessage[]>(
    []
  );

  const [text, setText] = useState("");
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState<
    number[]
  >([]);
  const [addingMembers, setAddingMembers] = useState(false);
  const { showIds, showTimestamps } = useVisibility();

  function formatDate(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  }

  const meRef = useRef<User | null>(null);
  const activeUserRef = useRef<User | null>(null);
  const activeRoomRef = useRef<Room | null>(null);

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  async function fetchConversations(t: string) {
    const res = await fetch(
      "http://localhost:4000/conversations",
      { headers: { Authorization: `Bearer ${t}` } }
    );
    if (res.ok) {
      const data = await res.json();
      setConversations(data);
    }
  }

  async function fetchRooms(t: string) {
    const res = await fetch("http://localhost:4000/rooms", {
      headers: { Authorization: `Bearer ${t}` },
    });
    if (res.ok) {
      const data = await res.json();
      setRooms(data);
    }
  }

  useEffect(() => {
    const t = localStorage.getItem("token");
    if (!t) return;

    setToken(t);

    async function loadMe() {
      const res = await fetch("http://localhost:4000/me", {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMe(data);
      }
    }

    const s = io("http://localhost:4000", {
      auth: { token: t },
    });

    s.on("receive_message", (msg) => {
      const currentMe = meRef.current;
      const currentActive = activeUserRef.current;
      if (!currentMe) return;
      const otherId =
        msg.from === currentMe.id ? msg.to : msg.from;
      if (currentActive && otherId === currentActive.id) {
        setDmMessages((m) => [
          ...m,
          {
            sender_id: msg.from,
            receiver_id: msg.to,
            content: msg.content,
            created_at: msg.created_at || new Date().toISOString(),
          },
        ]);
      }
      fetchConversations(t);
    });

    s.on("receive_room_message", (msg) => {
      const currentRoom = activeRoomRef.current;
      if (currentRoom && msg.room_id === currentRoom.id) {
        setRoomMessages((m) => [
          ...m,
          {
            sender_id: msg.sender_id,
            content: msg.content,
            created_at: msg.created_at || new Date().toISOString(),
          },
        ]);
      }
    });

    setSocket(s);

    loadMe();
    fetchConversations(t);
    fetchRooms(t);

    return () => s.disconnect();
  }, []);

  useEffect(() => {
    if (!token) return;
    const timer = setTimeout(async () => {
      const res = await fetch(
        `http://localhost:4000/users?search=${encodeURIComponent(
          query
        )}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, token]);

  useEffect(() => {
    if (!token) return;
    const userParam = searchParams.get("user");
    const messageParam = searchParams.get("message");
    if (!userParam) return;

    const userId = Number(userParam);
    if (!Number.isFinite(userId)) return;

    async function loadUser() {
      const res = await fetch(
        `http://localhost:4000/users/${userId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setMode("dm");
        setActiveRoom(null);
        setActiveUser({ id: data.id, name: data.name });
        if (messageParam) {
          setText(messageParam);
        }
      }
    }

    loadUser();
  }, [searchParams, token]);

  useEffect(() => {
    if (!token || !activeUser) return;

    fetch(`http://localhost:4000/chat/${activeUser.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setDmMessages(data));
  }, [activeUser, token]);

  useEffect(() => {
    if (!token || !activeRoom) return;

    fetch(
      `http://localhost:4000/rooms/${activeRoom.id}/messages`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )
      .then((res) => res.json())
      .then((data) => setRoomMessages(data));

    if (socket) {
      socket.emit("join_room", { roomId: activeRoom.id });
    }
  }, [activeRoom, token, socket]);

  function resetComposer() {
    setText("");
  }

  function sendMessage() {
    if (!text.trim() || !socket || !activeUser) return;

    socket.emit("send_message", {
      to: activeUser.id,
      content: text,
    });

    resetComposer();
    if (token) {
      fetchConversations(token);
    }
  }

  function sendRoomMessage() {
    if (!text.trim() || !socket || !activeRoom) return;

    socket.emit("send_room_message", {
      roomId: activeRoom.id,
      content: text,
    });

    resetComposer();
  }

  const dmSidebarItems = useMemo(() => {
    if (query.trim()) {
      return users.map((u) => ({
        id: u.id,
        name: u.name,
        last_message: "Start a new chat",
        last_at: "",
        isUserSearch: true,
      }));
    }

    return conversations.map((c) => ({
      ...c,
      isUserSearch: false,
    }));
  }, [query, users, conversations]);

  function toggleMember(id: number) {
    setSelectedMemberIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  }

  async function createRoom() {
    if (!token || !roomName.trim()) return;

    const res = await fetch("http://localhost:4000/rooms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: roomName.trim(),
        memberIds: selectedMemberIds,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      await fetchRooms(token);
      setActiveRoom({
        id: data.id,
        name: roomName.trim(),
        created_at: new Date().toISOString(),
      });
      setMode("room");
      setCreatingRoom(false);
      setRoomName("");
      setSelectedMemberIds([]);
    }
  }

  async function addMembers() {
    if (!token || !activeRoom || selectedMemberIds.length === 0) {
      return;
    }

    const res = await fetch(
      `http://localhost:4000/rooms/${activeRoom.id}/members`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          memberIds: selectedMemberIds,
        }),
      }
    );

    if (res.ok) {
      setAddingMembers(false);
      setSelectedMemberIds([]);
    }
  }

  const showDm = mode === "dm";
  const showRoom = mode === "room";

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white flex flex-col">
        <Navbar />

        <div className="flex-1 w-full flex">
          <aside className="w-80 border-r border-neutral-800 p-4 space-y-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users..."
              className="w-full bg-neutral-800 rounded-xl px-3 py-2 text-sm outline-none"
            />

            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wider text-neutral-500">
                Direct Messages
              </div>
              <div className="space-y-2 overflow-y-auto max-h-56">
                {dmSidebarItems.map((item) => (
                  <button
                    key={`dm-${item.id}`}
                    className={`w-full text-left p-3 rounded-xl ${
                      activeUser?.id === item.id && showDm
                        ? "bg-neutral-800"
                        : "bg-neutral-900 hover:bg-neutral-800"
                    }`}
                    onClick={() => {
                      setMode("dm");
                      setActiveRoom(null);
                      setActiveUser({ id: item.id, name: item.name });
                      setAddingMembers(false);
                    }}
                  >
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-xs text-neutral-400 truncate">
                      {item.last_message}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-wider text-neutral-500">
                  Rooms
                </div>
                <button
                  className="text-xs text-blue-400 hover:text-blue-300"
                  onClick={() => {
                    setCreatingRoom((v) => !v);
                    setAddingMembers(false);
                    setSelectedMemberIds([]);
                  }}
                >
                  {creatingRoom ? "Cancel" : "New"}
                </button>
              </div>

              {creatingRoom && (
                <div className="bg-neutral-900 rounded-xl p-3 space-y-3">
                  <input
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Room name..."
                    className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  />
                  <div className="text-xs text-neutral-400">
                    Add members:
                  </div>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {users.map((u) => (
                      <label
                        key={`member-${u.id}`}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.includes(u.id)}
                          onChange={() => toggleMember(u.id)}
                        />
                        <span>{u.name}</span>
                      </label>
                    ))}
                  </div>
                  <button
                    className="w-full bg-blue-600 rounded-lg py-1.5 text-sm font-semibold"
                    onClick={createRoom}
                    disabled={!roomName.trim()}
                  >
                    Create room
                  </button>
                </div>
              )}

              <div className="space-y-2 overflow-y-auto max-h-56">
                {rooms.map((room) => (
                  <button
                    key={`room-${room.id}`}
                    className={`w-full text-left p-3 rounded-xl ${
                      activeRoom?.id === room.id && showRoom
                        ? "bg-neutral-800"
                        : "bg-neutral-900 hover:bg-neutral-800"
                    }`}
                    onClick={() => {
                      setMode("room");
                      setActiveUser(null);
                      setActiveRoom(room);
                      setAddingMembers(false);
                    }}
                  >
                    <div className="font-semibold">{room.name}</div>
                    {showIds && (
                      <div className="text-xs text-neutral-500">
                        Room ID: {room.id}
                      </div>
                    )}
                    {room.created_by_admin && (
                      <div className="text-[10px] text-blue-400">
                        Admin added
                      </div>
                    )}
                    <div className="text-xs text-neutral-400 truncate">
                      Group chat
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <section className="flex-1 flex flex-col">
            <div className="border-b border-neutral-800 px-4 py-3 flex items-center justify-between">
              <div>
                <div className="font-semibold">
                  {showDm
                    ? activeUser?.name || "Select a chat"
                    : activeRoom?.name || "Select a room"}
                </div>
                <div className="text-xs text-neutral-400">
                  {showDm
                    ? activeUser
                      ? "One-to-one chat"
                      : "Choose a user from the list"
                    : activeRoom
                    ? "Group chat"
                    : "Choose a room from the list"}
                </div>
              </div>

              {showRoom && activeRoom && (
                <button
                  className="text-xs text-blue-400 hover:text-blue-300"
                  onClick={() => {
                    setAddingMembers((v) => !v);
                    setCreatingRoom(false);
                    setSelectedMemberIds([]);
                  }}
                >
                  {addingMembers ? "Cancel" : "Add members"}
                </button>
              )}
            </div>

            {showRoom && addingMembers && activeRoom && (
              <div className="border-b border-neutral-800 p-4">
                <div className="text-xs text-neutral-400 mb-2">
                  Select users to add:
                </div>
                <div className="flex flex-wrap gap-3">
                  {users.map((u) => (
                    <label
                      key={`add-${u.id}`}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMemberIds.includes(u.id)}
                        onChange={() => toggleMember(u.id)}
                      />
                      <span>{u.name}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-3">
                  <button
                    className="bg-blue-600 rounded-lg px-4 py-1.5 text-sm font-semibold"
                    onClick={addMembers}
                    disabled={selectedMemberIds.length === 0}
                  >
                    Add to room
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 p-4 space-y-2 overflow-y-auto">
              {showDm &&
                dmMessages.map((m, i) => (
                  <div
                    key={`dm-${i}`}
                    className={`max-w-[70%] px-3 py-2 rounded-xl text-sm ${
                      m.sender_id === me?.id
                        ? "ml-auto bg-blue-600"
                        : "bg-neutral-800"
                    }`}
                  >
                    {m.content}
                    {showTimestamps && (
                      <div className="text-[10px] text-neutral-300 mt-1">
                        {formatDate(m.created_at)}
                      </div>
                    )}
                  </div>
                ))}

              {showRoom &&
                roomMessages.map((m, i) => (
                  <div
                    key={`room-${i}`}
                    className={`max-w-[70%] px-3 py-2 rounded-xl text-sm ${
                      m.sender_id === me?.id
                        ? "ml-auto bg-blue-600"
                        : "bg-neutral-800"
                    }`}
                  >
                    {m.content}
                    {showTimestamps && (
                      <div className="text-[10px] text-neutral-300 mt-1">
                        {formatDate(m.created_at)}
                      </div>
                    )}
                  </div>
                ))}
            </div>

            <div className="border-t border-neutral-800 p-4">
              <div className="flex gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-neutral-800 rounded-xl px-4 py-2 text-sm outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (showDm) sendMessage();
                      if (showRoom) sendRoomMessage();
                    }
                  }}
                  disabled={showDm ? !activeUser : !activeRoom}
                />
                <button
                  onClick={() =>
                    showDm ? sendMessage() : sendRoomMessage()
                  }
                  className="bg-blue-600 px-4 rounded-xl text-sm font-semibold disabled:opacity-50"
                  disabled={showDm ? !activeUser : !activeRoom}
                >
                  Send
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </AuthGuard>
  );
}
