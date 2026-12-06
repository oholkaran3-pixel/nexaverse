import { FormEvent, useState } from "react";
import { ShieldAlert, UserCheck, X, LogOut } from "lucide-react";
import type { User } from "../types";

interface AuthModalProps {
  user: User | null;
  onLogin: (user: User) => void;
  onLogout: () => void;
  onClose: () => void;
}

export function AuthModal({ user, onLogin, onLogout, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("operator@nexaverse.demo");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.includes("@") || password.length < 4) {
      setError("Please enter a valid email and a password of at least 4 characters.");
      return;
    }
    const displayName =
      mode === "register" && name.trim()
        ? name.trim()
        : email.split("@")[0].replace(/[._-]/g, " ");
    onLogin({
      id: Date.now(),
      name: displayName,
      email: email.trim(),
      role: "City Operator (Demo)",
    });
    onClose();
  };

  const handleDemoAccess = () => {
    onLogin({
      id: 1,
      name: "Alex Rivera",
      email: "demo.operator@nexaverse.io",
      role: "Smart City Director (Demo)",
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Demo Authentication">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>{user ? "Operator Profile (Demo)" : mode === "login" ? "Demo Login" : "Demo Registration"}</h2>
            <p className="demo-notice">
              <ShieldAlert size={14} />
              <span>Local demo authentication only — not production security.</span>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {user ? (
          <div className="profile-box">
            <div className="profile-avatar">{user.name.slice(0, 2).toUpperCase()}</div>
            <div className="profile-details">
              <h3>{user.name}</h3>
              <p>{user.email}</p>
              <span className="status-badge optimal">{user.role}</span>
            </div>
            <button
              type="button"
              className="btn-danger-outline"
              onClick={() => {
                onLogout();
                onClose();
              }}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form-grid">
            {mode === "register" && (
              <label className="field-label">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                />
              </label>
            )}
            <label className="field-label">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@nexaverse.demo"
                required
              />
            </label>
            <label className="field-label">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>

            {error && <p className="form-error">{error}</p>}

            <div className="auth-actions">
              <button type="submit" className="btn-primary-neon">
                {mode === "login" ? "Sign In (Demo)" : "Create Demo Account"}
              </button>
              <button type="button" className="btn-secondary-glass" onClick={handleDemoAccess}>
                <UserCheck size={16} />
                <span>Instant Demo User</span>
              </button>
            </div>

            <button
              type="button"
              className="btn-link"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login"
                ? "Need a demo account? Register here"
                : "Already have a demo account? Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
