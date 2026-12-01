import { useRef, useState } from "react";
import * as Yup from "yup";
import { AtSign, Camera, KeyRound, Mail, Phone, User } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { updateProfile, uploadAvatar } from "../api/user";
import { changePassword } from "../api/auth";
import { Alert, Avatar, Button, Card, CardBody, CardFooter, Field, Input, PageHeader, PasswordInput, Spinner, Tabs, toast } from "../components/ui";
import { digitsOnly, getErrorMessage, yupErrors } from "../lib/format";

const profileSchema = Yup.object({
  full_name: Yup.string().required("Full name is required").max(150),
  mobile_number: Yup.string()
    .required("Mobile number is required")
    .matches(/^\d+$/, "Only digits allowed")
    .min(10, "Minimum 10 digits")
    .max(13, "Maximum 13 digits"),
});

const tabs = [
  { id: "profile", label: "Personal details", icon: User },
  { id: "password", label: "Password", icon: KeyRound },
];

export default function Profile() {
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const [tab, setTab] = useState("profile");
  const fileRef = useRef(null);

  // Profile form
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [mobile, setMobile] = useState(user?.mobile_number || "");
  const [profileError, setProfileError] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const dirty = fullName !== (user?.full_name || "") || mobile !== (user?.mobile_number || "");

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError("");
    setFieldErrors({});
    try {
      await profileSchema.validate({ full_name: fullName, mobile_number: mobile }, { abortEarly: false });
    } catch (err) {
      setFieldErrors(yupErrors(err));
      return;
    }
    setProfileLoading(true);
    try {
      const res = await updateProfile({ full_name: fullName, mobile_number: mobile });
      updateUser(res.data?.data || { full_name: fullName, mobile_number: mobile });
      toast.success("Profile updated");
    } catch (err) {
      setProfileError(getErrorMessage(err, "Update failed"));
    } finally {
      setProfileLoading(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Only JPEG, PNG or WebP images are allowed");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be 5 MB or smaller");
    setAvatarLoading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await uploadAvatar(fd);
      updateUser({ profile_pic: res.data?.data?.profile_pic });
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Upload failed"));
    } finally {
      setAvatarLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError("");
    if (newPassword !== confirmPassword) return setPwError("Passwords do not match");
    if (newPassword.length < 6) return setPwError("Password must be at least 6 characters");
    setPwLoading(true);
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword, confirm_password: confirmPassword });
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(getErrorMessage(err, "Change failed"));
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="My profile" description="Manage your personal details and password." />

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Identity card */}
        <Card className="h-fit">
          <CardBody className="flex flex-col items-center text-center">
            <div className="relative">
              <Avatar src={user?.profile_pic} name={user?.full_name} size="xl" className="h-24 w-24 text-3xl shadow-sm" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={avatarLoading}
                className="absolute bottom-0 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white shadow transition-colors hover:bg-brand-700 disabled:opacity-70"
                aria-label="Change profile photo"
                title="Change profile photo"
              >
                {avatarLoading ? <Spinner size={15} className="text-white" /> : <Camera size={15} />}
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} className="hidden" />
            </div>
            <p className="mt-4 text-base font-semibold text-slate-900">{user?.full_name}</p>
            <p className="text-sm text-slate-500">@{user?.username}</p>
            <div className="mt-5 w-full space-y-2.5 border-t border-slate-100 pt-5 text-left text-sm">
              <p className="flex items-center gap-2.5 text-slate-600">
                <Mail size={15} className="shrink-0 text-slate-400" />
                <span className="truncate">{user?.email}</span>
              </p>
              {user?.mobile_number && (
                <p className="flex items-center gap-2.5 text-slate-600">
                  <Phone size={15} className="shrink-0 text-slate-400" />
                  <span className="tabular-nums">{user.mobile_number}</span>
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Forms */}
        <Card>
          <Tabs tabs={tabs} value={tab} onChange={setTab} className="px-3" />

          {tab === "profile" && (
            <form onSubmit={handleProfileSubmit} noValidate>
              <CardBody className="space-y-5">
                {profileError && <Alert tone="danger">{profileError}</Alert>}
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" required error={fieldErrors.full_name}>
                    <Input leftIcon={User} value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </Field>
                  <Field label="Mobile number" required error={fieldErrors.mobile_number}>
                    <Input leftIcon={Phone} inputMode="numeric" value={mobile} onChange={(e) => setMobile(digitsOnly(e.target.value))} maxLength={13} />
                  </Field>
                  <Field label="Email" hint="Contact support to change your email">
                    <Input leftIcon={Mail} value={user?.email || ""} disabled />
                  </Field>
                  <Field label="Username">
                    <Input leftIcon={AtSign} value={user?.username || ""} disabled />
                  </Field>
                </div>
              </CardBody>
              <CardFooter>
                <Button
                  variant="ghost"
                  disabled={!dirty || profileLoading}
                  onClick={() => {
                    setFullName(user?.full_name || "");
                    setMobile(user?.mobile_number || "");
                    setFieldErrors({});
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" loading={profileLoading} disabled={!dirty}>
                  Save changes
                </Button>
              </CardFooter>
            </form>
          )}

          {tab === "password" && (
            <form onSubmit={handlePasswordSubmit}>
              <CardBody className="max-w-md space-y-5">
                {pwError && <Alert tone="danger">{pwError}</Alert>}
                <Field label="Current password" required>
                  <PasswordInput value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" />
                </Field>
                <Field label="New password" required hint="At least 6 characters">
                  <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
                </Field>
                <Field label="Confirm new password" required error={confirmPassword && newPassword !== confirmPassword ? "Passwords do not match" : undefined}>
                  <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
                </Field>
              </CardBody>
              <CardFooter>
                <Button type="submit" loading={pwLoading} leftIcon={KeyRound}>
                  Update password
                </Button>
              </CardFooter>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
