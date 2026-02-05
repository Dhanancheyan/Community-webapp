"use client";

import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import AuthGuard from "../components/AuthGuard";
import { useVisibility } from "../components/VisibilityContext";

type Profile = {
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
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  bio: string | null;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const { showIds } = useVisibility();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    async function loadProfile() {
      const res = await fetch("http://localhost:4000/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      }
    }

    loadProfile();
  }, []);

  async function saveProfile() {
    if (!profile) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    setSaving(true);
    setStatus("");

    const res = await fetch("http://localhost:4000/me", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: profile.name,
        phone: profile.phone,
        course: profile.course,
        year: profile.year,
        dob: profile.dob,
        department: profile.department,
        roll_no: profile.roll_no,
        gender: profile.gender,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        country: profile.country,
        bio: profile.bio,
        password: password || undefined,
      }),
    });

    setSaving(false);
    if (res.ok) {
      setStatus("Profile updated.");
      setPassword("");
    } else {
      setStatus("Failed to update profile.");
    }
  }

  if (!profile) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-neutral-950 text-white">
          <Navbar />
          <div className="max-w-3xl mx-auto p-4 text-sm text-neutral-400">
            Loading profile...
          </div>
        </main>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-neutral-950 text-white">
        <Navbar />

        <div className="max-w-3xl mx-auto p-4 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">My Profile</h1>
            <p className="text-sm text-neutral-400">
              Update your university details.{" "}
              {showIds
                ? "User ID and email cannot be changed."
                : "Email cannot be changed."}
            </p>
          </div>

          {status && (
            <div className="text-sm text-blue-400">{status}</div>
          )}

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {showIds && (
                <div>
                  <label className="text-sm text-neutral-300">
                    User ID
                  </label>
                  <input
                    value={profile.id}
                    disabled
                    className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none opacity-70"
                  />
                </div>
              )}
              <div>
                <label className="text-sm text-neutral-300">Email</label>
                <input
                  value={profile.email}
                  disabled
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none opacity-70"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Full Name</label>
                <input
                  value={profile.name}
                  onChange={(e) =>
                    setProfile({ ...profile, name: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Phone</label>
                <input
                  value={profile.phone || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, phone: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Course</label>
                <input
                  value={profile.course || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, course: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Year</label>
                <input
                  value={profile.year ?? ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      year: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">
                  Department
                </label>
                <input
                  value={profile.department || ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      department: e.target.value,
                    })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Roll No</label>
                <input
                  value={profile.roll_no || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, roll_no: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">DOB</label>
                <input
                  type="date"
                  value={profile.dob || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, dob: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Gender</label>
                <input
                  value={profile.gender || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, gender: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">City</label>
                <input
                  value={profile.city || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, city: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">State</label>
                <input
                  value={profile.state || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, state: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Country</label>
                <input
                  value={profile.country || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, country: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-sm text-neutral-300">Address</label>
                <input
                  value={profile.address || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, address: e.target.value })
                  }
                  className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-neutral-300">Bio</label>
              <textarea
                value={profile.bio || ""}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                rows={3}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-sm text-neutral-300">
                Change Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"
                placeholder="Leave blank to keep current password"
              />
            </div>

            <div className="flex justify-end">
              <button
                className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"
                onClick={saveProfile}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
