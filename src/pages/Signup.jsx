import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import * as Yup from "yup";
import { ArrowLeft, AtSign, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { signupRequestOtp, signupResendOtp, signupVerifyOtp } from "../api/auth";
import { useAuthStore } from "../store/authStore";
import AuthShell from "../components/AuthShell";
import { Alert, Button, Field, Input, PasswordInput, cn } from "../components/ui";
import { digitsOnly, getErrorMessage, usernameOnly, yupErrors } from "../lib/format";

const signupSchema = Yup.object({
  full_name: Yup.string().required("Full name is required").max(150),
  username: Yup.string()
    .required("Username is required")
    .matches(/^[a-z_]+$/, "Only lowercase letters & underscore allowed")
    .min(4, "Minimum 4 characters")
    .max(20, "Maximum 20 characters"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  mobile_number: Yup.string()
    .required("Mobile number is required")
    .matches(/^\d+$/, "Only digits allowed")
    .min(10, "Minimum 10 digits")
    .max(13, "Maximum 13 digits"),
  password: Yup.string().required("Password is required").min(6, "Minimum 6 characters"),
});

const EMPTY_OTP = ["", "", "", "", "", ""];

function Steps({ step }) {
  const items = ["Your details", "Verify email"];
  const current = step === "details" ? 0 : 1;
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs font-medium">
      {items.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2">
          <span
            className={cn(
              "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
              i <= current ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400"
            )}
          >
            {i + 1}
          </span>
          <span className={i <= current ? "text-slate-900" : "text-slate-400"}>{label}</span>
          {i < items.length - 1 && <span className={cn("h-px flex-1", current > i ? "bg-brand-600" : "bg-slate-200")} />}
        </li>
      ))}
    </ol>
  );
}

export default function Signup() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [step, setStep] = useState("details");
  const [form, setForm] = useState({ full_name: "", username: "", email: "", mobile_number: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState(EMPTY_OTP);
  const [resendIn, setResendIn] = useState(0);
  const [resending, setResending] = useState(false);
  const [info, setInfo] = useState("");
  const inputsRef = useRef([]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    try {
      await signupSchema.validate(form, { abortEarly: false });
    } catch (err) {
      setFieldErrors(yupErrors(err));
      return;
    }
    setLoading(true);
    try {
      await signupRequestOtp(form);
      setStep("otp");
      setOtp(EMPTY_OTP);
      setInfo(`We sent a 6-digit code to ${form.email}`);
      setResendIn(60);
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send code"));
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (i, value) => {
    const d = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = d;
    setOtp(next);
    if (d && i < 5) inputsRef.current[i + 1]?.focus();
  };

  const handleOtpKeyDown = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) inputsRef.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) inputsRef.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) inputsRef.current[i + 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    const text = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    e.preventDefault();
    const next = [...EMPTY_OTP];
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setOtp(next);
    inputsRef.current[Math.min(text.length, 5)]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    const code = otp.join("");
    if (code.length !== 6) {
      setError("Enter the 6-digit code");
      return;
    }
    setLoading(true);
    try {
      const res = await signupVerifyOtp({ email: form.email, otp: code });
      const { user, token } = res.data.data;
      setAuth(user, token);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Verification failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || resending) return;
    setError("");
    setInfo("");
    setResending(true);
    try {
      await signupResendOtp({ email: form.email });
      setInfo(`A new code has been sent to ${form.email}`);
      setOtp(EMPTY_OTP);
      setResendIn(60);
      inputsRef.current[0]?.focus();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to resend code"));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title={step === "details" ? "Create your account" : "Check your inbox"}
      subtitle={step === "details" ? "Join the rescue network in a couple of steps." : "Enter the 6-digit code to verify your email."}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Sign in
          </Link>
        </>
      }
    >
      <Steps step={step} />
      {error && <Alert tone="danger" className="mb-5">{error}</Alert>}

      {step === "details" ? (
        <form onSubmit={handleDetailsSubmit} className="space-y-4" noValidate>
          <Field label="Full name" error={fieldErrors.full_name}>
            <Input leftIcon={User} value={form.full_name} onChange={set("full_name")} autoComplete="name" placeholder="e.g. Priya Sharma" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" error={fieldErrors.username} hint={!fieldErrors.username && "Lowercase & _ only"}>
              <Input leftIcon={AtSign} value={form.username} onChange={(e) => setForm({ ...form, username: usernameOnly(e.target.value) })} maxLength={20} placeholder="priya_s" />
            </Field>
            <Field label="Mobile number" error={fieldErrors.mobile_number}>
              <Input leftIcon={Phone} inputMode="numeric" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: digitsOnly(e.target.value) })} maxLength={13} placeholder="9876543210" />
            </Field>
          </div>
          <Field label="Email address" error={fieldErrors.email}>
            <Input type="email" leftIcon={Mail} value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" />
          </Field>
          <Field label="Password" error={fieldErrors.password}>
            <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" placeholder="At least 6 characters" />
          </Field>
          <Button type="submit" size="lg" fullWidth loading={loading} className="!mt-6">
            {loading ? "Sending code…" : "Continue"}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-5">
          {info && <Alert tone="info">{info}</Alert>}
          <div className="flex justify-between gap-2" onPaste={handleOtpPaste}>
            {otp.map((d, i) => (
              <input
                key={i}
                ref={(el) => (inputsRef.current[i] = el)}
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={d}
                aria-label={`Digit ${i + 1}`}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                className={cn(
                  "h-14 w-full min-w-0 rounded-xl border bg-white text-center text-xl font-bold text-slate-900 shadow-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15",
                  d ? "border-brand-300" : "border-slate-200"
                )}
              />
            ))}
          </div>
          <Button type="submit" size="lg" fullWidth loading={loading} leftIcon={ShieldCheck}>
            {loading ? "Verifying…" : "Verify & create account"}
          </Button>
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("details");
                setError("");
                setInfo("");
              }}
              className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft size={15} /> Edit details
            </button>
            {resendIn > 0 ? (
              <span className="tabular-nums text-slate-400">Resend in {resendIn}s</span>
            ) : (
              <button type="button" onClick={handleResend} disabled={resending} className="font-semibold text-brand-700 hover:text-brand-800 disabled:opacity-50">
                {resending ? "Sending…" : "Resend code"}
              </button>
            )}
          </div>
        </form>
      )}
    </AuthShell>
  );
}
