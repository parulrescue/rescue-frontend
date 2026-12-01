import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, ClipboardList, Clock, Monitor, Plus, Truck, UserRound } from "lucide-react";
import { getRescues } from "../api/rescue";
import { useAuthStore } from "../store/authStore";
import { RescueStatusBadge } from "../components/RescueStatus";
import { Avatar, Button, Card, CardHeader, EmptyState, PageHeader, Skeleton, StatCard } from "../components/ui";
import { formatDate, formatTime } from "../lib/format";

/** Total count for one status (uses the list endpoint with limit=1 and reads pagination.total). */
function useRescueCount(status) {
  const params = { page: 1, limit: 1, ...(status ? { status } : {}) };
  const { data, isLoading } = useQuery({
    queryKey: ["rescues", params],
    queryFn: () => getRescues(params),
  });
  return { count: data?.data?.pagination?.total ?? 0, isLoading };
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const firstName = (user?.full_name || "there").split(" ")[0];

  const recentParams = { page: 1, limit: 6 };
  const { data, isLoading } = useQuery({
    queryKey: ["rescues", recentParams],
    queryFn: () => getRescues(recentParams),
  });
  const rescues = data?.data?.data || [];

  const total = useRescueCount();
  const pending = useRescueCount("pending");
  const inProgress = useRescueCount("in_progress");
  const completed = useRescueCount("completed");

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description="Here's an overview of the rescues you're involved in."
        actions={
          <Button as={Link} to="/rescues/new" leftIcon={Plus}>
            Report a rescue
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total rescues" value={total.count} icon={ClipboardList} tone="brand" loading={total.isLoading} hint="All time" to="/rescues" />
        <StatCard label="Pending" value={pending.count} icon={Clock} tone="warning" loading={pending.isLoading} hint="Waiting for action" />
        <StatCard label="In progress" value={inProgress.count} icon={Truck} tone="info" loading={inProgress.isLoading} hint="On the way" />
        <StatCard label="Completed" value={completed.count} icon={CheckCircle2} tone="success" loading={completed.isLoading} hint="Safely delivered" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent rescues"
            description="The latest cases logged"
            actions={
              <Button as={Link} to="/rescues" variant="ghost" size="sm" rightIcon={ArrowRight}>
                View all
              </Button>
            }
          />
          {isLoading ? (
            <div className="divide-y divide-slate-100">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : rescues.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No rescues yet"
              description="When you report a rescue it will show up here."
              action={
                <Button as={Link} to="/rescues/new" size="sm" leftIcon={Plus}>
                  Report your first rescue
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {rescues.map((r) => (
                <li key={r.id}>
                  <Link to={`/rescues/${r.id}`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">#{r.id}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{r.animal_type}</p>
                      <p className="truncate text-xs text-slate-500">
                        {formatDate(r.rescue_date)} · {formatTime(r.rescue_date)}
                        {r.from_area ? ` · ${r.from_area}` : ""}
                      </p>
                    </div>
                    <RescueStatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-4 p-5">
              <Avatar src={user?.profile_pic} name={user?.full_name} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{user?.full_name}</p>
                <p className="truncate text-sm text-slate-500">{user?.email}</p>
                {user?.username && <p className="truncate text-xs text-slate-400">@{user.username}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 border-t border-slate-100 text-sm">
              <Link to="/profile" className="flex items-center justify-center gap-2 py-3 font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
                <UserRound size={16} /> Profile
              </Link>
              <Link to="/sessions" className="flex items-center justify-center gap-2 border-l border-slate-100 py-3 font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
                <Monitor size={16} /> Sessions
              </Link>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
              <p className="text-sm font-medium text-brand-100">Found an animal in need?</p>
              <p className="mt-1 text-lg font-bold leading-snug">Log it now so the team can respond quickly.</p>
              <Button as={Link} to="/rescues/new" variant="secondary" size="sm" leftIcon={Plus} className="mt-4">
                New rescue
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
