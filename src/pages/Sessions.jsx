import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Globe, LogOut, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { getSessions, revokeSession } from "../api/auth";
import { Button, Card, CardHeader, ConfirmDialog, EmptyState, LoadingState, PageHeader, toast } from "../components/ui";
import { formatDateTime, getErrorMessage } from "../lib/format";

const isMobile = (ua = "") => /android|iphone|ipad|mobile/i.test(ua);

export default function Sessions() {
  const queryClient = useQueryClient();
  const [target, setTarget] = useState(null);
  const [error, setError] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["sessions"], queryFn: getSessions });
  const sessions = data?.data?.data || [];

  const revokeMutation = useMutation({
    mutationFn: revokeSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      setTarget(null);
      toast.success("Session signed out");
    },
    onError: (err) => setError(getErrorMessage(err, "Failed to revoke session")),
  });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Active sessions" description="Devices currently signed in to your account. Sign out any you don't recognise." />

      <Card>
        <CardHeader icon={ShieldCheck} title="Signed-in devices" description={!isLoading ? `${sessions.length} active session${sessions.length === 1 ? "" : "s"}` : undefined} />
        {isLoading ? (
          <LoadingState label="Loading sessions…" />
        ) : sessions.length === 0 ? (
          <EmptyState icon={Monitor} title="No active sessions" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {sessions.map((s) => {
              const Icon = isMobile(s.device_info) ? Smartphone : Monitor;
              return (
                <li key={s.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <Icon size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="line-clamp-2 break-words text-sm font-semibold text-slate-900" title={s.device_info}>
                        {s.device_info || "Unknown device"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Globe size={12} /> {s.ip_address || "Unknown IP"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} /> Expires {formatDateTime(s.expires_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="danger-soft"
                    size="sm"
                    leftIcon={LogOut}
                    onClick={() => {
                      setError("");
                      setTarget(s);
                    }}
                    className="self-start sm:self-center"
                  >
                    Sign out
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={() => revokeMutation.mutate(target.id)}
        tone="warning"
        irreversible={false}
        title="Sign out this device?"
        description={
          <>
            <span className="font-medium text-slate-800">{target?.device_info || "This device"}</span> will need to sign in again. If it&apos;s the device
            you&apos;re using now, you&apos;ll be signed out.
          </>
        }
        confirmLabel="Sign out device"
        loading={revokeMutation.isPending}
        error={error}
      />
    </div>
  );
}
