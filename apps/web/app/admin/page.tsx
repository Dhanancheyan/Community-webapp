"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  course: string | null;
  year: number | null;
  dob: string | null;
  department: string | null;
  roll_no: string | null;
  gender: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  created_at: string;
  is_admin: boolean;
};

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [me, setMe] = useState<{ is_admin: boolean } | null>(null);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(
    null
  );
  const [roomName, setRoomName] = useState("");
  const [roomMembers, setRoomMembers] = useState("");

  async function loadMe() {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch("http://localhost:4000/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setMe({ is_admin: Boolean(data.is_admin) });
    }
  }

  async function loadUsers() {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch("http://localhost:4000/admin/users", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data);
    }
  }

  useEffect(() => {
    loadMe();
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [search, users]);

  async function toggleAdmin(userId: number, makeAdmin: boolean) {
    const token = localStorage.getItem("token");
    if (!token) return;

    const endpoint = makeAdmin
      ? `http://localhost:4000/admin/users/${userId}/make-admin`
      : `http://localhost:4000/admin/users/${userId}/remove-admin`;

    const res = await fetch(endpoint, {
      method: makeAdmin ? "POST" : "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      setStatus("Admin updated.");
      loadUsers();
    } else {
      setStatus("Failed to update admin.");
    }
  }

  async function deleteUser(userId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/admin/users/${userId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (res.ok) {
      setStatus("User deleted.");
      loadUsers();
    } else {
      setStatus("Failed to delete user.");
    }
  }

  async function resetPassword() {
    if (!selectedUserId || !newPassword) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    const res = await fetch(
      `http://localhost:4000/admin/users/${selectedUserId}/reset-password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword }),
      }
    );

    if (res.ok) {
      setStatus("Password reset.");
      setNewPassword("");
    } else {
      setStatus("Failed to reset password.");
    }
  }

  async function deletePost(postId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/admin/posts/${postId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setStatus(res.ok ? "Post deleted." : "Failed to delete post.");
  }

  async function deleteItem(itemId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/admin/items/${itemId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setStatus(res.ok ? "Item deleted." : "Failed to delete item.");
  }

  async function deleteComment(commentId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/admin/comments/${commentId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setStatus(res.ok ? "Comment deleted." : "Failed to delete comment.");
  }

  async function deleteRoom(roomId: number) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await fetch(
      `http://localhost:4000/admin/rooms/${roomId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setStatus(res.ok ? "Room deleted." : "Failed to delete room.");
  }

  async function createAdminRoom() {
    const token = localStorage.getItem("token");
    if (!token || !roomName.trim()) return;

    const members = roomMembers
      .split(",")
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v));

    const res = await fetch("http://localhost:4000/admin/rooms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: roomName.trim(),
        memberIds: members,
      }),
    });

    if (res.ok) {
      setStatus("Room created.");
      setRoomName("");
      setRoomMembers("");
    } else {
      setStatus("Failed to create room.");
    }
  }

  if (me && !me.is_admin) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-neutral-950 text-white">
          <Navbar />
          <div className="max-w-3xl mx-auto p-4 text-sm text-neutral-400">
            Admin access only.
          </div>
        </main>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-6xl mx-auto p-4 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Admin Console</h1>
            <p className="text-sm text-neutral-400">
              Manage users, admins, and moderation actions.
            </p>
          </div>

          {status && (
            <div className="text-sm text-blue-400">{status}</div>
          )}

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-4">
            <div className="text-sm text-neutral-400">Users</div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
            />
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {filtered.map((u) => (
                <div
                  key={u.id}
                  className="border border-neutral-800 rounded-lg p-3 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">
                        {u.name}{" "}
                        {u.is_admin && (
                          <span className="text-xs text-blue-400">
                            (Admin)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {u.email}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="bg-neutral-800 px-3 py-1.5 rounded-lg text-sm"
                        onClick={() =>
                          toggleAdmin(u.id, !u.is_admin)
                        }
                      >
                        {u.is_admin ? "Remove Admin" : "Make Admin"}
                      </button>
                      <button
                        className="bg-red-600 px-3 py-1.5 rounded-lg text-sm"
                        onClick={() => deleteUser(u.id)}
                      >
                        Delete User
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center gap-2">
                    <input
                      value={
                        selectedUserId === u.id ? newPassword : ""
                      }
                      onChange={(e) => {
                        setSelectedUserId(u.id);
                        setNewPassword(e.target.value);
                      }}
                      placeholder="New password for reset"
                      className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                    />
                    <button
                      className="bg-blue-600 px-3 py-1.5 rounded-lg text-sm"
                      onClick={resetPassword}
                      disabled={selectedUserId !== u.id}
                    >
                      Reset Password
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-neutral-400">
                    {u.course && <span>Course: {u.course}</span>}
                    {u.year && <span>Year: {u.year}</span>}
                    {u.department && (
                      <span>Dept: {u.department}</span>
                    )}
                    {u.city && <span>City: {u.city}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-2">
              <div className="font-semibold">Moderation</div>
              <div className="text-xs text-neutral-400">
                Use these endpoints to delete posts, items, or rooms by
                ID.
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Post ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-post-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-post-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    deletePost(Number(el.value));
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Comment ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-comment-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-comment-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    deleteComment(Number(el.value));
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Item ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-item-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-item-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    deleteItem(Number(el.value));
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Room ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-room-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-room-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    deleteRoom(Number(el.value));
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Lost/Found ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-lost-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-lost-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    fetch(
                      `http://localhost:4000/admin/lost-found/${Number(
                        el.value
                      )}`,
                      {
                        method: "DELETE",
                        headers: {
                          Authorization: `Bearer ${localStorage.getItem(
                            "token"
                          )}`,
                        },
                      }
                    ).then((res) =>
                      setStatus(
                        res.ok
                          ? "Lost/Found deleted."
                          : "Failed to delete lost/found."
                      )
                    );
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Complaint ID"
                  className="flex-1 bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                  id="admin-complaint-id"
                />
                <button
                  className="bg-red-600 px-3 rounded-lg text-sm"
                  onClick={() => {
                    const el = document.getElementById(
                      "admin-complaint-id"
                    ) as HTMLInputElement | null;
                    if (!el || !el.value) return;
                    fetch(
                      `http://localhost:4000/admin/complaints/${Number(
                        el.value
                      )}`,
                      {
                        method: "DELETE",
                        headers: {
                          Authorization: `Bearer ${localStorage.getItem(
                            "token"
                          )}`,
                        },
                      }
                    ).then((res) =>
                      setStatus(
                        res.ok
                          ? "Complaint deleted."
                          : "Failed to delete complaint."
                      )
                    );
                    el.value = "";
                  }}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-3">
              <div className="font-semibold">Admin Rooms</div>
              <input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name"
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <input
                value={roomMembers}
                onChange={(e) => setRoomMembers(e.target.value)}
                placeholder="Member IDs (comma separated)"
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <button
                className="bg-blue-600 px-3 py-2 rounded-lg text-sm font-semibold"
                onClick={createAdminRoom}
              >
                Create room
              </button>
              <div className="text-xs text-neutral-400">
                Rooms created here show as "Admin added" in chat.
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
