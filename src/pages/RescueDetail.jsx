import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock, FileText, Image as ImageIcon, PawPrint, Pencil, Phone, Route, Users } from "lucide-react";
import { getRescue, updateRescueDate } from "../api/rescue";
import { RescueStatusBadge } from "../components/RescueStatus";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  DatePicker,
  DetailItem,
  EmptyState,
  LoadingState,
  MediaThumb,
  MediaViewer,
  PageHeader,
  toast,
} from "../components/ui";
import { asArray, formatDateTime, getErrorMessage, toDatetimeLocal } from "../lib/format";

function RouteStop({ color, label, address, pincode, area, last }) {
  return (
    <div className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ring-4 ${color}`} />
        {!last && <span className="my-1 w-px flex-1 bg-slate-200" />}
      </div>
      <div className={last ? "" : "pb-6"}>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1 text-sm font-medium text-slate-900">{address || "—"}</p>
        {(pincode || area) && <p className="mt-0.5 text-xs text-slate-500">{[area, pincode].filter(Boolean).join(" · ")}</p>}
      </div>
    </div>
  );
}

export default function RescueDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [viewer, setViewer] = useState(null);
  const [draftDate, setDraftDate] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["rescue", id],
    queryFn: () => getRescue(id),
  });

  const raw = data?.data?.data;
  const rescue = raw ? { ...raw, images: asArray(raw.images), persons: asArray(raw.persons) } : null;

  const dateMut = useMutation({
    mutationFn: (rescue_date) => updateRescueDate(id, rescue_date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rescue", id] });
      queryClient.invalidateQueries({ queryKey: ["rescues"] });
      toast.success("Rescue date updated");
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update date")),
  });

  if (isLoading) return <LoadingState label="Loading rescue…" />;
  if (error || !rescue)
    return (
      <Card>
        <EmptyState
          icon={PawPrint}
          title={error ? "Couldn't load this rescue" : "Rescue not found"}
          description="It may have been removed, or you may not have access."
          action={<Button variant="secondary" onClick={() => navigate("/rescues")}>Back to rescues</Button>}
        />
      </Card>
    );

  const media = [...rescue.images.filter((m) => m.media_type !== "video"), ...rescue.images.filter((m) => m.media_type === "video")];
  const viewerItems = media.map((m) => ({ url: m.image_url, type: m.media_type === "video" ? "video" : "image" }));
  const originalDate = toDatetimeLocal(rescue.rescue_date);

  return (
    <>
      <PageHeader
        back={{ onClick: () => navigate(-1), label: "Back" }}
        title={`Rescue #${rescue.id}`}
        meta={
          <>
            <RescueStatusBadge status={rescue.status} />
            <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
              <PawPrint size={14} /> {rescue.animal_type}
            </span>
          </>
        }
        actions={
          <DatePicker
            withTime
            clearable={false}
            align="end"
            value={draftDate ?? originalDate}
            onChange={setDraftDate}
            onClose={() => {
              if (draftDate && draftDate !== originalDate) dateMut.mutate(new Date(draftDate).toISOString());
              setDraftDate(null);
            }}
            renderTrigger={({ triggerProps }) => (
              <Button {...triggerProps} variant="secondary" leftIcon={CalendarDays} rightIcon={Pencil} loading={dateMut.isPending}>
                {formatDateTime(rescue.rescue_date)}
              </Button>
            )}
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Photos & videos" icon={ImageIcon} description={`${media.length} file${media.length === 1 ? "" : "s"}`} />
            <CardBody>
              {media.length ? (
                <div className="flex flex-wrap gap-3">
                  {media.map((m, i) => (
                    <MediaThumb key={m.id || i} src={m.image_url} type={m.media_type === "video" ? "video" : "image"} size="lg" onClick={() => setViewer(i)} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No media uploaded.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Route" icon={Route} />
            <CardBody>
              <RouteStop color="bg-emerald-500 ring-emerald-100" label="Pickup" address={rescue.from_address} pincode={rescue.from_pincode} area={rescue.from_area} />
              <RouteStop color="bg-brand-600 ring-brand-100" label="Drop-off" address={rescue.to_address} pincode={rescue.to_pincode} area={rescue.to_area} last />
            </CardBody>
          </Card>

          {rescue.animal_description && (
            <Card>
              <CardHeader title="Description" icon={FileText} />
              <CardBody>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{rescue.animal_description}</p>
              </CardBody>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Info provider" icon={Phone} />
            <CardBody className="flex items-center gap-3">
              <Avatar name={rescue.info_provider_name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{rescue.info_provider_name}</p>
                {rescue.info_provider_number && (
                  <a href={`tel:${rescue.info_provider_number}`} className="text-sm tabular-nums text-brand-700 hover:underline">
                    {rescue.info_provider_number}
                  </a>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Rescue team" icon={Users} description={rescue.persons.length ? `${rescue.persons.length} member${rescue.persons.length === 1 ? "" : "s"}` : undefined} />
            <CardBody>
              {rescue.persons.length ? (
                <ul className="space-y-3">
                  {rescue.persons.map((p) => {
                    const name = p.user?.full_name || p.full_name || `User #${p.user_id}`;
                    return (
                      <li key={p.id || p.user_id} className="flex items-center gap-3">
                        <Avatar name={name} src={p.user?.profile_pic} size="sm" />
                        <span className="text-sm font-medium text-slate-800">{name}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No team members assigned.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <dl className="grid gap-4">
                <DetailItem label="Rescue date" icon={CalendarDays}>{formatDateTime(rescue.rescue_date)}</DetailItem>
                {rescue.updatedAt && <DetailItem label="Last updated" icon={Clock}>{formatDateTime(rescue.updatedAt)}</DetailItem>}
              </dl>
            </CardBody>
          </Card>
        </div>
      </div>

      {viewer !== null && <MediaViewer items={viewerItems} index={viewer} onClose={() => setViewer(null)} />}
    </>
  );
}
