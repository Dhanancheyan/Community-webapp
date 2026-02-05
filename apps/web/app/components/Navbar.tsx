"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVisibility } from "./VisibilityContext";

export default function Navbar() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("Account");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { showIds, showTimestamps, setShowIds, setShowTimestamps } =
    useVisibility();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("http://localhost:4000/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setIsAdmin(Boolean(data.is_admin));
        if (data?.name) setUserName(String(data.name));
      })
      .catch(() => {
        setIsAdmin(false);
      });
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  function logout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  return (
    <div className="sticky top-0 bg-neutral-950 border-b border-neutral-800">
      <div className="max-w-xl mx-auto p-4 flex justify-between items-center">
        <div className="flex items-center gap-4 font-semibold">
          <a href="/feed" className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-7 w-7 rounded-md object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display =
                  "none";
              }}
            />
            <span className="text-white">NITT</span>
          </a>
          <a href="/feed" className="text-neutral-400 hover:text-white">
            Feed
          </a>
          <a href="/chat" className="text-neutral-400 hover:text-white">
            Chat
          </a>
          <a href="/marketplace" className="text-neutral-400 hover:text-white">
            Market
          </a>
          <a href="/misc" className="text-neutral-400 hover:text-white">
            Misc
          </a>
          {isAdmin && (
            <a
              href="/admin"
              className="text-neutral-400 hover:text-white"
            >
              Admin
            </a>
          )}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="text-sm text-neutral-100 hover:text-white bg-neutral-900/80 border border-neutral-800/70 px-3 py-1.5 rounded-full flex items-center gap-2 shadow-sm hover:shadow transition"
          >
            <span className="max-w-[140px] truncate">{userName}</span>
            <svg
              viewBox="0 0 20 20"
              aria-hidden="true"
              className="h-4 w-4 text-neutral-400"
            >
              <path
                d="M6 8l4 4 4-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-neutral-800/70 bg-neutral-900/95 backdrop-blur shadow-xl p-3 space-y-2 z-50">
              <a
                href="/profile"
                className="block px-3 py-2 rounded-xl text-sm text-neutral-100 hover:bg-neutral-800/70 transition"
              >
                User Profile
              </a>
              <div className="px-3 py-2 rounded-xl bg-neutral-950/70 border border-neutral-800/70">
                <div className="text-xs text-neutral-400 mb-2">
                  Visibility
                </div>
                <label className="flex items-center justify-between text-sm text-neutral-100">
                  <span>Show timestamps</span>
                  <input
                    type="checkbox"
                    checked={showTimestamps}
                    onChange={(e) =>
                      setShowTimestamps(e.target.checked)
                    }
                  />
                </label>
                <label className="mt-2 flex items-center justify-between text-sm text-neutral-100">
                  <span>Show IDs</span>
                  <input
                    type="checkbox"
                    checked={showIds}
                    onChange={(e) => setShowIds(e.target.checked)}
                  />
                </label>
              </div>
              <button
                onClick={logout}
                className="w-full text-left px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-neutral-800/70 transition"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
