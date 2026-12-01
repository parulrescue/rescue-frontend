import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Yup from "yup";
import { Camera, Flag, MapPin, Navigation, PawPrint, Phone, Plus, User, Users } from "lucide-react";
import { createRescue, getAnimals, getToAddresses } from "../api/rescue";
import { lookupUsers, searchUsers } from "../api/user";
import {
  Alert,
  Autocomplete,
  Button,
  Card,
  Field,
  FieldGroup,
  FileDrop,
  Input,
  PageHeader,
  PeoplePicker,
  Select,
  Textarea,
  UserOption,
  cn,
  toast,
} from "../components/ui";
import { digitsOnly, getErrorMessage, yupErrors } from "../lib/format";

const rescueSchema = Yup.object({
  animalType: Yup.string().required("Animal type is required"),
  infoName: Yup.string().required("Info provider name is required"),
  infoNumber: Yup.string()
    .required("Info provider number is required")
    .matches(/^\d+$/, "Only digits allowed")
    .min(10, "Minimum 10 digits")
    .max(13, "Maximum 13 digits"),
  fromAddress: Yup.string().required("From address is required"),
  fromPincode: Yup.string().matches(/^\d*$/, "Only digits allowed").max(6, "Maximum 6 digits"),
  toAddress: Yup.string().required("To address is required"),
  toPincode: Yup.string().matches(/^\d*$/, "Only digits allowed").max(6, "Maximum 6 digits"),
});

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/x-msvideo", "video/webm"];

const fetchLookup = async (q) => (q.length >= 3 ? (await lookupUsers(q)).data?.data || [] : []);

function Section({ step, children }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex gap-4">
        <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white sm:inline-flex">{step}</span>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </Card>
  );
}

export default function RescueCreate() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [animalType, setAnimalType] = useState("");
  const [animalDesc, setAnimalDesc] = useState("");
  const [infoName, setInfoName] = useState("");
  const [infoNumber, setInfoNumber] = useState("");
  const [infoUserId, setInfoUserId] = useState(null);
  const [fromAddress, setFromAddress] = useState("");
  const [fromPincode, setFromPincode] = useState("");
  const [fromArea, setFromArea] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [toPincode, setToPincode] = useState("");
  const [toArea, setToArea] = useState("");
  const [selectedPersons, setSelectedPersons] = useState([]);
  const [images, setImages] = useState([]);

  const { data: animalsData, isLoading: animalsLoading } = useQuery({ queryKey: ["animals"], queryFn: getAnimals });
  const animals = (animalsData?.data?.data || []).filter((a) => a.is_active !== false);

  const { data: toAddressesData } = useQuery({ queryKey: ["to-addresses"], queryFn: getToAddresses });
  const toAddresses = toAddressesData?.data?.data || [];

  const selectToAddress = (addr) => {
    setToAddress(addr.address);
    setToPincode(addr.pincode || "");
    setToArea(addr.area || "");
  };

  const selectInfoProvider = (user) => {
    setInfoName(user.full_name);
    setInfoNumber(user.mobile_number);
    setInfoUserId(user.id);
  };

  const mutation = useMutation({
    mutationFn: createRescue,
    onSuccess: (res) => {
      toast.success("Rescue created");
      navigate(`/rescues/${res.data.data.id}`);
    },
    onError: (err) => setError(getErrorMessage(err, "Failed to create rescue")),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setError("");
    let errs = {};
    try {
      await rescueSchema.validate({ animalType, infoName, infoNumber, fromAddress, fromPincode, toAddress, toPincode }, { abortEarly: false });
    } catch (err) {
      errs = yupErrors(err);
    }
    if (images.length === 0) errs.images = "Add at least 1 photo or video";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setError("Please fix the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const fd = new FormData();
    fd.append("animal_type", animalType);
    if (animalDesc) fd.append("animal_description", animalDesc);
    fd.append("info_provider_name", infoName);
    fd.append("info_provider_number", infoNumber);
    if (infoUserId) fd.append("info_provider_user_id", infoUserId);
    fd.append("from_address", fromAddress);
    if (fromPincode) fd.append("from_pincode", fromPincode);
    if (fromArea) fd.append("from_area", fromArea);
    fd.append("to_address", toAddress);
    if (toPincode) fd.append("to_pincode", toPincode);
    if (toArea) fd.append("to_area", toArea);
    if (selectedPersons.length) fd.append("rescue_person_ids", JSON.stringify(selectedPersons.map((p) => p.id)));
    images.forEach((img) => fd.append("images", img));
    mutation.mutate(fd);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Report a rescue" description="Fill in what you know — fields marked * are required." back={{ to: "/rescues", label: "All rescues" }} />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {error && <Alert tone="danger" onDismiss={() => setError("")}>{error}</Alert>}

        <Section step={1}>
          <FieldGroup title="Animal" description="What kind of animal needs help?" icon={PawPrint}>
            <Field label="Animal type" required error={fieldErrors.animalType}>
              <Select
                value={animalType}
                onChange={setAnimalType}
                options={animals.map((a) => ({ value: a.name, label: a.name }))}
                placeholder={animalsLoading ? "Loading…" : "Select animal type"}
                searchable
                searchPlaceholder="Search animals…"
                emptyText="No animals found"
              />
            </Field>
            <Field label="Condition / description" optional>
              <Textarea
                value={animalDesc}
                onChange={(e) => setAnimalDesc(e.target.value.slice(0, 1000))}
                maxLength={1000}
                showCount
                rows={3}
                placeholder="Injuries, behaviour, colour, anything that helps the team…"
              />
            </Field>
          </FieldGroup>
        </Section>

        <Section step={2}>
          <FieldGroup title="Photos & videos" description="At least one is required — up to 10 files." icon={Camera}>
            <Field error={fieldErrors.images}>
              <FileDrop files={images} onChange={setImages} accept={MEDIA_TYPES} maxFiles={10} maxImageMB={5} maxVideoMB={100} invalid={!!fieldErrors.images} />
            </Field>
          </FieldGroup>
        </Section>

        <Section step={3}>
          <FieldGroup title="Who reported it?" description="Start typing to pick a registered user, or enter details manually." icon={Phone}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Info provider name" required error={fieldErrors.infoName}>
                <Autocomplete
                  value={infoName}
                  onChange={(v) => {
                    setInfoName(v);
                    setInfoUserId(null);
                  }}
                  minChars={3}
                  fetchOptions={fetchLookup}
                  onSelect={selectInfoProvider}
                  renderOption={(u) => <UserOption user={u} />}
                  leftIcon={User}
                  placeholder="Type a name…"
                />
              </Field>
              <Field label="Info provider number" required error={fieldErrors.infoNumber}>
                <Autocomplete
                  value={infoNumber}
                  onChange={(v) => {
                    setInfoNumber(digitsOnly(v));
                    setInfoUserId(null);
                  }}
                  minChars={3}
                  fetchOptions={fetchLookup}
                  onSelect={selectInfoProvider}
                  renderOption={(u) => <UserOption user={u} />}
                  leftIcon={Phone}
                  inputMode="numeric"
                  maxLength={13}
                  placeholder="Type a number…"
                />
              </Field>
            </div>
            {infoUserId && <p className="text-xs font-medium text-emerald-700">✓ Linked to a registered user</p>}
          </FieldGroup>
        </Section>

        <Section step={4}>
          <FieldGroup title="Rescue team" description="Add the people who are helping with this rescue." icon={Users}>
            <PeoplePicker value={selectedPersons} onChange={setSelectedPersons} fetchUsers={async (q) => (await searchUsers(q)).data?.data || []} />
          </FieldGroup>
        </Section>

        <Section step={5}>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
            <FieldGroup title="Pickup location" description="Where is the animal now?" icon={MapPin}>
              <Field label="Full address" required error={fieldErrors.fromAddress}>
                <Textarea value={fromAddress} onChange={(e) => setFromAddress(e.target.value)} rows={3} placeholder="Street, landmark, city" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pincode" error={fieldErrors.fromPincode}>
                  <Input value={fromPincode} onChange={(e) => setFromPincode(digitsOnly(e.target.value))} inputMode="numeric" maxLength={6} placeholder="380001" />
                </Field>
                <Field label="Area">
                  <Input value={fromArea} onChange={(e) => setFromArea(e.target.value)} placeholder="e.g. Navrangpura" />
                </Field>
              </div>
            </FieldGroup>

            <FieldGroup title="Drop-off location" description="Where will the animal be taken?" icon={Flag}>
              {toAddresses.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Navigation size={12} /> Saved places
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {toAddresses.map((addr) => {
                      const active = toAddress === addr.address;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => selectToAddress(addr)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                            active ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"
                          )}
                        >
                          {addr.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <Field label="Full address" required error={fieldErrors.toAddress}>
                <Textarea value={toAddress} onChange={(e) => setToAddress(e.target.value)} rows={3} placeholder="Shelter, hospital or clinic address" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pincode" error={fieldErrors.toPincode}>
                  <Input value={toPincode} onChange={(e) => setToPincode(digitsOnly(e.target.value))} inputMode="numeric" maxLength={6} placeholder="380001" />
                </Field>
                <Field label="Area">
                  <Input value={toArea} onChange={(e) => setToArea(e.target.value)} placeholder="e.g. Paldi" />
                </Field>
              </div>
            </FieldGroup>
          </div>
        </Section>

        {/* Sticky action bar */}
        <div className="sticky bottom-0 z-10 -mx-4 border-t border-slate-200 bg-white/90 backdrop-blur-md sm:mx-0 sm:mb-2 sm:rounded-xl sm:border sm:shadow-pop">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <p className="hidden text-sm text-slate-500 sm:block">
              {images.length} file{images.length === 1 ? "" : "s"} · {selectedPersons.length} team member{selectedPersons.length === 1 ? "" : "s"}
            </p>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button variant="secondary" onClick={() => navigate(-1)} className="flex-1 sm:flex-none">
                Cancel
              </Button>
              <Button type="submit" leftIcon={Plus} loading={mutation.isPending} className="flex-1 sm:flex-none">
                {mutation.isPending ? "Creating…" : "Create rescue"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
