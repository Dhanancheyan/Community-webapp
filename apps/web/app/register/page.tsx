export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">
      <div className="w-full max-w-sm bg-neutral-900 rounded-xl p-6 space-y-6">
        <h1 className="text-2xl font-bold text-center">Create account</h1>

        <input
          type="text"
          placeholder="Name"
          className="w-full rounded-lg bg-neutral-800 px-4 py-2 outline-none"
        />

        <input
          type="email"
          placeholder="Email"
          className="w-full rounded-lg bg-neutral-800 px-4 py-2 outline-none"
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full rounded-lg bg-neutral-800 px-4 py-2 outline-none"
        />

        <button className="w-full rounded-lg bg-blue-600 py-2 font-semibold">
          Register
        </button>

        <p className="text-sm text-neutral-400 text-center">
          Already have an account?{" "}
          <a href="/login" className="text-blue-500 hover:underline">
            Login
          </a>
        </p>
      </div>
    </main>
  );
}

