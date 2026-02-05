"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { useVisibility } from "../components/VisibilityContext";

type LostFound = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  status: string;
  is_anonymous: boolean;
  created_at: string;
  user_name: string | null;
};

type Complaint = {
  id: number;
  subject: string;
  description: string;
  is_anonymous: boolean;
  created_at: string;
  user_name: string | null;
};

export default function MiscPage() {
  const [tab, setTab] = useState<"lost" | "complaints">("lost");
  const [isAdmin, setIsAdmin] = useState(false);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [time, setTime] = useState("all");
  const [advanced, setAdvanced] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const [lostStatus, setLostStatus] = useState("all");
  const [lostList, setLostList] = useState<LostFound[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const { showIds, showTimestamps } = useVisibility();

  const [lostTitle, setLostTitle] = useState("");
  const [lostDesc, setLostDesc] = useState("");
  const [lostLocation, setLostLocation] = useState("");
  const [lostAnon, setLostAnon] = useState(false);
  const [lostKind, setLostKind] = useState("lost");

  const [compSubject, setCompSubject] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [compAnon, setCompAnon] = useState(false);

  function formatDate(value?: string) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("http://localhost:4000/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setIsAdmin(Boolean(data.is_admin)))
      .catch(() => setIsAdmin(false));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const params = new URLSearchParams({
      search,
      sort,
      time,
    });
    if (advanced && start) params.set("start", start);
    if (advanced && end) params.set("end", end);

    if (tab === "lost") {
      if (lostStatus !== "all") params.set("status", lostStatus);
      fetch(`http://localhost:4000/misc/lost-found?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then(setLostList);
    } else {
      fetch(`http://localhost:4000/misc/complaints?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then(setComplaints);
    }
  }, [tab, search, sort, time, advanced, start, end, lostStatus]);

  const hasLost = useMemo(() => lostList.length > 0, [lostList]);
  const hasComplaints = useMemo(
    () => complaints.length > 0,
    [complaints]
  );

  async function submitLostFound() {
    const token = localStorage.getItem("token");
    if (!token) return;
    if (!lostTitle.trim()) return;

    const res = await fetch("http://localhost:4000/misc/lost-found", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: lostTitle.trim(),
        description: lostDesc.trim(),
        location: lostLocation.trim(),
        status: lostKind,
        isAnonymous: lostAnon,
      }),
    });

    if (res.ok) {
      setLostTitle("");
      setLostDesc("");
      setLostLocation("");
      setLostAnon(false);
    }
  }

  async function submitComplaint() {
    const token = localStorage.getItem("token");
    if (!token) return;
    if (!compSubject.trim() || !compDesc.trim()) return;

    const res = await fetch("http://localhost:4000/misc/complaints", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subject: compSubject.trim(),
        description: compDesc.trim(),
        isAnonymous: compAnon,
      }),
    });

    if (res.ok) {
      setCompSubject("");
      setCompDesc("");
      setCompAnon(false);
    }
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-5xl mx-auto p-4 space-y-6">
          <div className="flex gap-3">
            <button
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                tab === "lost"
                  ? "bg-blue-600"
                  : "bg-neutral-800"
              }`}
              onClick={() => setTab("lost")}
            >
              Lost & Found
            </button>
            <button
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                tab === "complaints"
                  ? "bg-blue-600"
                  : "bg-neutral-800"
              }`}
              onClick={() => setTab("complaints")}
            >
              Suggestions / Complaints
            </button>
          </div>

          <div className="flex flex-col gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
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
              {tab === "lost" && (
                <select
                  value={lostStatus}
                  onChange={(e) => setLostStatus(e.target.value)}
                  className="bg-neutral-900 rounded-lg px-3 py-2 text-sm outline-none"
                >
                  <option value="all">All status</option>
                  <option value="lost">Lost</option>
                  <option value="found">Found</option>
                </select>
              )}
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

          {tab === "lost" && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-3">
              <div className="font-semibold">Post Lost/Found</div>
              <input
                value={lostTitle}
                onChange={(e) => setLostTitle(e.target.value)}
                placeholder="Title"
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <textarea
                value={lostDesc}
                onChange={(e) => setLostDesc(e.target.value)}
                placeholder="Description"
                rows={3}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <input
                value={lostLocation}
                onChange={(e) => setLostLocation(e.target.value)}
                placeholder="Location (optional)"
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={lostKind}
                  onChange={(e) => setLostKind(e.target.value)}
                  className="bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                >
                  <option value="lost">Lost</option>
                  <option value="found">Found</option>
                </select>
                <label className="flex items-center gap-2 text-sm text-neutral-300">
                  <input
                    type="checkbox"
                    checked={lostAnon}
                    onChange={(e) => setLostAnon(e.target.checked)}
                  />
                  Publish anonymously
                </label>
                <button
                  className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold"
                  onClick={submitLostFound}
                >
                  Publish
                </button>
              </div>
            </div>
          )}

          {tab === "complaints" && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-3">
              <div className="font-semibold">Submit Complaint</div>
              <input
                value={compSubject}
                onChange={(e) => setCompSubject(e.target.value)}
                placeholder="Subject"
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <textarea
                value={compDesc}
                onChange={(e) => setCompDesc(e.target.value)}
                placeholder="Describe the issue or suggestion"
                rows={4}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <label className="flex items-center gap-2 text-sm text-neutral-300">
                  <input
                    type="checkbox"
                    checked={compAnon}
                    onChange={(e) => setCompAnon(e.target.checked)}
                  />
                  Publish anonymously
                </label>
                <button
                  className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold"
                  onClick={submitComplaint}
                >
                  Submit
                </button>
              </div>
            </div>
          )}

          {tab === "lost" && (
            <div className="space-y-3">
              {!hasLost && (
                <div className="text-sm text-neutral-400">
                  No lost/found posts yet.
                </div>
              )}
              {lostList.map((item) => (
                <div
                  key={item.id}
                  className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-xs text-neutral-400 uppercase">
                      {item.status}
                    </div>
                  </div>
                  {showIds && (
                    <div className="text-xs text-neutral-500">
                      ID: {item.id}
                    </div>
                  )}
                  {showTimestamps && (
                    <div className="text-xs text-neutral-500">
                      Posted: {formatDate(item.created_at)}
                    </div>
                  )}
                  <div className="text-sm text-neutral-300">
                    {item.description}
                  </div>
                  {item.location && (
                    <div className="text-sm text-neutral-400">
                      Location: {item.location}
                    </div>
                  )}
                  <div className="text-xs text-neutral-500">
                    Posted by:{" "}
                    {item.user_name || "Anonymous"}
                    {isAdmin && item.is_anonymous && item.user_name
                      ? " (anonymous)"
                      : ""}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "complaints" && (
            <div className="space-y-3">
              {!hasComplaints && (
                <div className="text-sm text-neutral-400">
                  No complaints yet.
                </div>
              )}
              {complaints.map((c) => (
                <div
                  key={c.id}
                  className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-2"
                >
                  <div className="font-semibold">{c.subject}</div>
                  {showIds && (
                    <div className="text-xs text-neutral-500">
                      ID: {c.id}
                    </div>
                  )}
                  {showTimestamps && (
                    <div className="text-xs text-neutral-500">
                      Posted: {formatDate(c.created_at)}
                    </div>
                  )}
                  <div className="text-sm text-neutral-300">
                    {c.description}
                  </div>
                  <div className="text-xs text-neutral-500">
                    Posted by: {c.user_name || "Anonymous"}
                    {isAdmin && c.is_anonymous && c.user_name
                      ? " (anonymous)"
                      : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </AuthGuard>
  );
}
