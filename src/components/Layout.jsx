import { Link, Outlet, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Monitor, Plus, PlusCircle, UserRound } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { logout as logoutApi } from "../api/auth";
import Logo from "./Logo";
import { AppShell, Button } from "./ui";

const navGroups = [
  {
    label: "Rescues",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/rescues", label: "All rescues", icon: ClipboardList },
      { to: "/rescues/new", label: "New rescue", icon: PlusCircle },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/profile", label: "Profile", icon: UserRound },
      { to: "/sessions", label: "Sessions", icon: Monitor },
    ],
  },
];

const menuItems = [
  { to: "/profile", label: "My profile", icon: UserRound },
  { to: "/sessions", label: "Active sessions", icon: Monitor },
];

export default function Layout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {
      /* token may already be invalid */
    }
    logout();
    navigate("/login");
  };

  return (
    <AppShell
      logo={Logo}
      brandName="Animal Rescue"
      brandTagline="Rescue tracker"
      navGroups={navGroups}
      user={{ name: user?.full_name || "User", subtitle: user?.username ? `@${user.username}` : undefined, email: user?.email, avatar: user?.profile_pic }}
      menuItems={menuItems}
      onLogout={handleLogout}
      headerActions={
        <Button as={Link} to="/rescues/new" size="sm" leftIcon={Plus} className="hidden sm:inline-flex">
          New rescue
        </Button>
      }
    >
      <Outlet />
    </AppShell>
  );
}
