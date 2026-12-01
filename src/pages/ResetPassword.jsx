import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, TriangleAlert } from "lucide-react";
import { resetPassword } from "../api/auth";
import AuthShell from "../components/AuthShell";
import { Alert, Button, Field, PasswordInput, cn } from "../components/ui";
import { getErrorMessage } from "../lib/format";

function StatusBlock({ icon: Icon, tone, title, children, action }) {
  return (
    <div className="text-center">
      <span className={cn("mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full", tone === "danger" ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600")}>
        <Icon size={26} />
      </span>
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{children}</p>
      <div className="mt-6">{action}</div>
    </div>
  );
}

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);

  useEffect(() => {
    if (timeLeft <= 0 || success) return;
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, success]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await resetPassword({ token, password, confirmPassword });
      setSuccess(true);
    } catch (err) {
      setError(getErrorMessage(err, "Reset failed"));
    } finally {
      setLoading(false);
    }
  };

  const requestNew = (
    <Button as={Link} to="/forgot-password" fullWidth>
      Request a new link
    </Button>
  );

  if (!token) {
    return (
      <AuthShell>
        <StatusBlock icon={TriangleAlert} tone="danger" title="Invalid reset link" action={requestNew}>
          This link is missing its reset token. Please request a new one.
        </StatusBlock>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell>
        <StatusBlock
          icon={CheckCircle2}
          tone="success"
          title="Password updated"
          action={
            <Button as={Link} to="/login" fullWidth leftIcon={ArrowLeft}>
              Go to sign in
            </Button>
          }
        >
          Your password has been reset. You can now sign in with the new password.
        </StatusBlock>
      </AuthShell>
    );
  }

  if (timeLeft <= 0) {
    return (
      <AuthShell>
        <StatusBlock icon={TriangleAlert} tone="danger" title="Link expired" action={requestNew}>
          For your security, reset links are valid for 5 minutes.
        </StatusBlock>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you haven't used before."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft size={15} /> Back to sign in
        </Link>
      }
    >
      <div className={cn("mb-5 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium", timeLeft < 60 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600")}>
        <Clock size={15} />
        Link expires in <span className="tabular-nums">{minutes}:{seconds.toString().padStart(2, "0")}</span>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="New password" hint="At least 8 characters">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="New password" />
        </Field>
        <Field label="Confirm password" error={confirmPassword && password !== confirmPassword ? "Passwords do not match" : undefined}>
          <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" placeholder="Repeat new password" />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={loading}>
          {loading ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </AuthShell>
  );
}
