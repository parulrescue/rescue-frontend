import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ClipboardList, Pencil, Plus, X } from "lucide-react";
import { getAnimals, getRescues, updateRescueDate } from "../api/rescue";
import { RescueStatusBadge, rescueStatusOptions } from "../components/RescueStatus";
import {
  Button,
  Card,
  CardToolbar,
  DatePicker,
  DateRangePicker,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  TableEmpty,
  TableSkeleton,
  toast,
  useDebouncedValue,
} from "../components/ui";
import { formatDate, formatTime, getErrorMessage, toDatetimeLocal } from "../lib/format";

/** Rescue date with an inline date + time editor. */
function RescueDateCell({ rescue }) {
  const queryClient = useQueryClient();
  const original = toDatetimeLocal(rescue.rescue_date);
  const [draft, setDraft] = useState(null);

  const dateMut = useMutation({
    mutationFn: (rescue_date) => updateRescueDate(rescue.id, rescue_date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rescues"] });
      toast.success(`Rescue #${rescue.id} date updated`);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update date")),
  });

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <DatePicker
        withTime
        clearable={false}
        align="end"
        value={draft ?? original}
        onChange={setDraft}
        onClose={() => {
          if (draft && draft !== original) dateMut.mutate(new Date(draft).toISOString());
          setDraft(null);
        }}
        renderTrigger={({ triggerProps }) => (
          <button
            {...triggerProps}
            title="Change rescue date"
            className="group -mx-2 -my-1 flex items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-slate-100"
          >
            <span>
              <span className="block whitespace-nowrap text-sm text-slate-700">{formatDate(rescue.rescue_date)}</span>
              <span className="block text-xs text-slate-400">{formatTime(rescue.rescue_date)}</span>
            </span>
            <Pencil size={13} className={dateMut.isPending ? "animate-pulse text-brand-600" : "text-slate-300 group-hover:text-slate-500"} />
          </button>
        )}
      />
    </div>
  );
}

const ALL_STATUSES = [{ value: "", label: "All statuses" }, ...rescueStatusOptions];

export default function RescueList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [animalType, setAnimalType] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data: animalsData } = useQuery({ queryKey: ["animals"], queryFn: getAnimals });
  const animals = (animalsData?.data?.data || []).filter((a) => a.is_active !== false);
  const animalOptions = [{ value: "", label: "All animals" }, ...animals.map((a) => ({ value: a.name, label: a.name }))];

  const filters = {
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(status && { status }),
    ...(animalType && { animal_type: animalType }),
    ...(range.from && { date_from: range.from }),
    ...(range.to && { date_to: range.to }),
  };
  const queryParams = { page, limit, ...filters };
  const activeFilters = Object.keys(filters).length;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["rescues", queryParams],
    queryFn: () => getRescues(queryParams),
    placeholderData: keepPreviousData,
  });
  const rescues = data?.data?.data || [];
  const pagination = data?.data?.pagination;

  // Any filter change goes back to page 1
  const withReset = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setAnimalType("");
    setRange({ from: "", to: "" });
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Rescues"
        description="Every rescue you've reported or been part of."
        actions={
          <Button as={Link} to="/rescues/new" leftIcon={Plus}>
            New rescue
          </Button>
        }
      />

      <Card>
        <CardToolbar>
          <SearchInput value={search} onChange={withReset(setSearch)} placeholder="Search animal, caller, address…" className="sm:w-72" />
          <Select value={status} onChange={withReset(setStatus)} options={ALL_STATUSES} className="sm:w-44" aria-label="Status" />
          <Select value={animalType} onChange={withReset(setAnimalType)} options={animalOptions} searchable={animals.length > 6} className="sm:w-44" aria-label="Animal" />
          <DateRangePicker value={range} onChange={withReset(setRange)} className="sm:w-60" />
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" leftIcon={X} onClick={clearFilters} className="sm:ml-auto">
              Clear filters
            </Button>
          )}
        </CardToolbar>

        <div className={isFetching && !isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <Table>
            <THead>
              <tr>
                <TH>Rescue</TH>
                <TH>Status</TH>
                <TH className="hidden md:table-cell">Info provider</TH>
                <TH className="hidden lg:table-cell">Route</TH>
                <TH>Rescue date</TH>
                <TH className="w-10" />
              </tr>
            </THead>
            {isLoading ? (
              <TableSkeleton cols={6} />
            ) : rescues.length === 0 ? (
              <TableEmpty
                colSpan={6}
                icon={ClipboardList}
                title={activeFilters ? "No rescues match these filters" : "No rescues yet"}
                description={activeFilters ? "Try a different search or clear the filters." : "Report a rescue and it will appear here."}
                action={
                  activeFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button as={Link} to="/rescues/new" size="sm" leftIcon={Plus}>
                      New rescue
                    </Button>
                  )
                }
              />
            ) : (
              <TBody>
                {rescues.map((r) => (
                  <TR key={r.id} onClick={() => navigate(`/rescues/${r.id}`)}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-slate-100 px-1.5 text-xs font-bold text-slate-600">#{r.id}</span>
                        <span className="font-semibold text-slate-900">{r.animal_type}</span>
                      </div>
                    </TD>
                    <TD>
                      <RescueStatusBadge status={r.status} />
                    </TD>
                    <TD className="hidden md:table-cell">
                      <p className="text-slate-900">{r.info_provider_name}</p>
                      {r.info_provider_number && <p className="text-xs tabular-nums text-slate-500">{r.info_provider_number}</p>}
                    </TD>
                    <TD className="hidden max-w-xs lg:table-cell">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="truncate" title={r.from_address}>{r.from_area || r.from_address}</span>
                        <ArrowRight size={13} className="shrink-0 text-slate-300" />
                        <span className="truncate" title={r.to_address}>{r.to_area || r.to_address}</span>
                      </div>
                    </TD>
                    <TD>
                      <RescueDateCell rescue={r} />
                    </TD>
                    <TD align="right">
                      <ArrowRight size={16} className="text-slate-300" />
                    </TD>
                  </TR>
                ))}
              </TBody>
            )}
          </Table>
        </div>

        <Pagination
          page={pagination?.page || page}
          totalPages={pagination?.total_pages}
          total={pagination?.total}
          pageSize={limit}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setLimit(n);
            setPage(1);
          }}
        />
      </Card>
    </>
  );
}
