import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MailCheck, Mail } from "lucide-react";
import { forgotPassword } from "../api/auth";
import AuthShell from "../components/AuthShell";
import { Alert, Button, Field, Input } from "../components/ui";
import { getErrorMessage } from "../lib/format";

const backLink = (
  <Link to="/login" className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900">
    <ArrowLeft size={15} /> Back to sign in
  </Link>
);

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword({ email });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send reset link"));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell footer={backLink}>
        <div className="text-center">
          <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <MailCheck size={26} />
          </span>
          <h1 className="text-xl font-bold text-slate-900">Check your email</h1>
          <p className="mt-2 text-sm text-slate-500">
            If an account exists for <span className="font-medium text-slate-800">{email}</span>, we&apos;ve sent a reset link. It expires in 5 minutes.
          </p>
          <Button variant="secondary" fullWidth className="mt-6" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link." footer={backLink}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Email address">
          <Input type="email" leftIcon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={loading}>
          {loading ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </AuthShell>
  );
}
