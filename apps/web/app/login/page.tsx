"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      router.push("/feed");
    }
  }, [router]);

  async function handleLogin() {
    setError("");

    const res = await fetch("http://localhost:4000/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      setError("Invalid email or password");
      return;
    }

    const data = await res.json();

    localStorage.setItem("token", data.token);

    router.push("/feed");
  }

  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">
      <div className="w-full max-w-sm bg-neutral-900 rounded-xl p-6 space-y-6">
        <h1 className="text-2xl font-bold text-center">Welcome back</h1>

        {error && (
          <div className="text-sm text-red-500 text-center">{error}</div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg bg-neutral-800 px-4 py-2 outline-none"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg bg-neutral-800 px-4 py-2 outline-none"
        />

        <button
          onClick={handleLogin}
          className="w-full rounded-lg bg-blue-600 py-2 font-semibold"
        >
          Login
        </button>


        <p className="text-sm text-neutral-400 text-center">
          New here?{" "}
          <a href="/register" className="text-blue-500 hover:underline">
            Register
          </a>
        </p>

        <div className="flex justify-center pt-2">
          <img
            src="/logo.png"
            alt="Logo"
            className="h-10 w-10 rounded-md object-cover"
          />
        </div>
      </div>
    </main>
  );
}
