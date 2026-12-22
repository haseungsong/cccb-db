import { setAttendanceAction } from "@/app/actions";

const labels: Record<string, string> = {
  attended: "참석 확인",
  no_show: "불참",
  rsvp_yes: "참석 예정",
  rsvp_no: "불참 예정",
};

export function attendanceLabel(status: string) {
  return labels[status] ?? (status || "미확인");
}

export function AttendanceButtons({
  contactId,
  eventId,
  status,
  redirectTo,
}: {
  contactId: string;
  eventId: string;
  status: string;
  redirectTo: string;
}) {
  const options: Array<[string, string, string]> = [
    ["attended", "참석", "bg-emerald-600 text-white"],
    ["no_show", "불참", "bg-rose-600 text-white"],
    ["rsvp_yes", "예정", "bg-cyan-600 text-white"],
    ["", "미확인", "bg-slate-200 text-slate-700"],
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={
          status === "attended"
            ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800"
            : status === "no_show"
              ? "rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800"
              : status
                ? "rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-bold text-cyan-800"
                : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500"
        }
      >
        {attendanceLabel(status)}
      </span>
      {options
        .filter(([value]) => value !== status)
        .map(([value, label, activeClass]) => (
          <form key={value || "none"} action={setAttendanceAction}>
            <input type="hidden" name="contactId" value={contactId} />
            <input type="hidden" name="eventId" value={eventId} />
            <input type="hidden" name="status" value={value} />
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <button
              type="submit"
              className={`rounded-full px-4 py-2.5 text-sm lg:px-2.5 lg:py-1 lg:text-xs font-semibold opacity-70 transition hover:opacity-100 ${activeClass}`}
            >
              {label}
            </button>
          </form>
        ))}
    </div>
  );
}
