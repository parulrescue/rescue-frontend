import Logo from "./Logo";
import { AuthLayout } from "./ui";

const highlights = [
  "Log a rescue in under a minute — photos, location and caller details in one place",
  "Follow every case from pending to safe arrival",
  "Coordinate with your rescue team members",
];

/** AuthLayout pre-filled with this app's branding. */
export default function AuthShell(props) {
  return <AuthLayout logo={Logo} brandName="Animal Rescue" highlights={highlights} {...props} />;
}
