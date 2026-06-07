import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message ?? "Login failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              hsl(var(--primary)) 0px,
              hsl(var(--primary)) 1px,
              transparent 1px,
              transparent 40px
            )`,
          }}
        />
      </div>

      <div className="relative w-full max-w-md px-6">
        {/* Logo block */}
        <div className="flex flex-col items-center mb-10">
          <div className="bg-primary rounded-2xl p-4 shadow-2xl mb-4">
            <svg
              viewBox="0 0 48 48"
              className="h-12 w-12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="48" height="48" rx="10" fill="hsl(var(--primary))" />
              <path
                d="M10 12h6v24h-6zM22 12h6v10h-6zM22 26h6v10h-6zM34 12h4v24h-4z"
                fill="hsl(var(--primary-foreground))"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-black tracking-tighter uppercase text-foreground">
            HYDRAA
          </h1>
          <p className="text-xs tracking-widest font-bold text-muted-foreground uppercase mt-1">
            Inventory Management System
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1 font-mono">
            Hyderabad Disaster Response and Assets Management Authority
          </p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-xl p-8">
          <h2 className="text-lg font-bold mb-6 text-foreground">
            Sign in to your account
          </h2>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-input bg-background text-foreground text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                placeholder="Enter your username"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-input bg-background text-foreground text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-primary text-primary-foreground font-bold rounded-lg text-sm uppercase tracking-wider hover:opacity-90 disabled:opacity-60 transition-all mt-2 shadow-md"
            >
              {isLoading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground/60">
            Contact your administrator if you need access.
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground/40 font-mono mt-6">
          Govt. of Telangana · HYDRAA IMS v1.0.0
        </p>
      </div>
    </div>
  );
}
