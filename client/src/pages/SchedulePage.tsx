import { useCallback, useEffect, useState } from "react";
import { getCurrentUser } from "../auth";
import { Link, useParams } from "react-router";
import { api } from "../api/client";
import "../css/SchedulePage.css";

const DAYS = [
    "monday", "tuesday", "wednesday", "thursday",
    "friday", "saturday", "sunday"
] as const;

type Day = (typeof DAYS)[number];

// "HH:mm" strings. Both null/empty = day off
type DayTimes = { start: string | null; end: string | null };
type Times = Record<Day, DayTimes>;
type FormTimes = Record<Day, { start: string; end: string }>;

type Version = {
    effectiveFrom: string | null;
    validUntil: string | null;
    times: Times;
};

type Week = {
    week: number;
    year: number;
    monday: string;
    sunday: string;
};

const LABELS: Record<Day, string> = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
};

const emptyForm: FormTimes = {
    monday: { start: "", end: "" },
    tuesday: { start: "", end: "" },
    wednesday: { start: "", end: "" },
    thursday: { start: "", end: "" },
    friday: { start: "", end: "" },
    saturday: { start: "", end: "" },
    sunday: { start: "", end: "" },
};


const TIME_OPTIONS: string[] = [];

for (let h = 0; h < 24; h++) {
    for (const m of ["00", "15", "30", "45"]) {
        TIME_OPTIONS.push(String(h).padStart(2, "0") + ":" + m);
    }
}

type TimeSelectProps = {
    value: string; // "HH:mm" or ""
    label: string;
    disabled?: boolean;
    className?: string;
    invalid?: boolean;
    onChange: (value: string) => void;
};

function TimeSelect({ value, label, disabled, className, invalid, onChange }: TimeSelectProps) {
    // Keep odd times from the backend (e.g. 08:10) selectable
    const options =
        value && !TIME_OPTIONS.includes(value)
            ? [...TIME_OPTIONS, value].sort()
            : TIME_OPTIONS;

    return (
        <select
            aria-label={label}
            aria-invalid={invalid}
            disabled={disabled}
            className={className}
            value={value}
            onChange={(e) => onChange(e.target.value)}
        >
            <option value="">--:--</option>
            {options.map((t) => (
                <option key={t} value={t}>{t}</option>
            ))}
        </select>
    );
}

// Turns an API error into a readable message
async function errorText(e: unknown) {
    if (e instanceof Response) {
        if (e.status === 401) return "You are not logged in.";
        if (e.status === 403) return "You are not allowed to do that.";
        if (e.status === 404) return "Not found.";
        if (e.status === 400) return await e.text();
        return "Request failed (" + e.status + ")";
    }
    return e instanceof Error ? e.message : "Something went wrong.";
}

// Date
function todayIso() {
    return new Date().toLocaleDateString("sv-SE");
}

function addDays(iso: string, days: number) {
    const d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);

    return d.toISOString().slice(0, 10);
}

function fmt(iso: string) {
    return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });
}

// Time
function toMinutes(time: string | null | undefined) {
    if (!time) return null;

    const [h = NaN, m = NaN] = time.split(":").map(Number);

    if (Number.isNaN(h) || Number.isNaN(m)) return null;

    return h * 60 + m;
}

// Hours worked for one day, 0 if the day is off or invalid
function dayHours(t: { start: string | null; end: string | null }) {
    const s = toMinutes(t.start);
    const e = toMinutes(t.end);

    if (s === null || e === null || e <= s) return 0;

    return (e - s) / 60;
}

function sumHours(values: number[]) {
    let total = 0;

    for (const v of values) {
        total += v;
    }

    return Math.round(total * 100) / 100;
}

function toForm(times: Times) {
    const form = {} as FormTimes;

    for (const d of DAYS) {
        form[d] = {
            start: times[d]?.start ?? "",
            end: times[d]?.end ?? "",
        };
    }

    return form;
}

function rangeText(v: Version) {
    if (!v.effectiveFrom) {
        if (v.validUntil) return "No schedule until " + fmt(v.validUntil);
        return "No schedule";
    }

    if (v.validUntil) {
        return "From " + fmt(v.effectiveFrom) + " until " + fmt(v.validUntil);
    }

    return "From " + fmt(v.effectiveFrom) + " onwards";
}

export default function SchedulePage() {
    const { userId } = useParams();
    const currentUser = getCurrentUser();
    const canEdit = currentUser?.role === "SystemOwner" || currentUser?.role === "Accountant";

    const [date, setDate] = useState(todayIso());
    const [version, setVersion] = useState<Version | null>(null);
    const [week, setWeek] = useState<Week | null>(null);
    const [history, setHistory] = useState<Version[]>([]);
    const [form, setForm] = useState<FormTimes>(emptyForm);
    const [validFrom, setValidFrom] = useState(todayIso());
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // Load the schedule, the week and the history
    const load = useCallback(async () => {
        if (!userId) {
            setError("No user ID was provided in the URL.");
            return;
        }

        setError(null);

        try {
            const v = (await api.schedule.scheduleGet(userId, { date })).data as Version;
            const w = (await api.week.weekGet({ date })).data as Week;
            const h = (await api.schedule.scheduleGetHistory(userId)).data as Version[];

            setVersion(v);
            setWeek(w);
            setHistory(h);
            setForm(toForm(v.times));
            setValidFrom(v.effectiveFrom ?? date);
        } catch (e) {
            setError(await errorText(e));
        }
    }, [userId, date]);

    useEffect(() => {
        void load();
    }, [load]);

    function go(next: string) {
        setMessage(null);
        setDate(next);
    }

    function goWeek(days: number) {
        go(addDays(week?.monday ?? date, days));
    }

    function goPreviousChange() {
        if (version?.effectiveFrom) {
            go(addDays(version.effectiveFrom, -1));
        }
    }

    function goNextChange() {
        if (version?.validUntil) {
            go(addDays(version.validUntil, 1));
        }
    }

    function setTime(d: Day, field: "start" | "end", value: string) {
        setForm({ ...form, [d]: { ...form[d], [field]: value } });
    }

    function clearDay(d: Day) {
        setForm({ ...form, [d]: { start: "", end: "" } });
    }

    function dayError(d: Day) {
        const { start, end } = form[d];

        // Both empty = day off
        if (start === "" && end === "") return null;

        if (start === "" || end === "") {
            return LABELS[d] + " needs both a start and an end time.";
        }

        const s = toMinutes(start);
        const e = toMinutes(end);

        if (s === null || e === null) {
            return LABELS[d] + " has an invalid time.";
        }

        if (e <= s) {
            return LABELS[d] + " must end after it starts.";
        }

        return null;
    }

    // Save
    async function save() {
        if (!userId) {
            setError("No user ID was provided.");
            return;
        }

        if (!canEdit) {
            setError("You are not allowed to edit schedules.");
            return;
        }

        if (!validFrom) {
            setError("Please select a valid start date.");
            return;
        }

        const times = {} as Times;

        for (const d of DAYS) {
            const problem = dayError(d);

            if (problem) {
                setError(problem);
                return;
            }

            const { start, end } = form[d];

            times[d] = start === "" ? { start: null, end: null } : { start, end };
        }

        setBusy(true);
        setError(null);
        setMessage(null);

        try {
            await api.schedule.scheduleSave(userId, validFrom, times);

            setMessage("Saved. Applies from " + fmt(validFrom) + ".");

            if (validFrom === date) {
                await load();
            } else {
                setDate(validFrom);
            }
        } catch (e) {
            setError(await errorText(e));
        } finally {
            setBusy(false);
        }
    }

    // Delete schedule
    async function removeVersion() {
        if (!canEdit) {
            setError("You are not allowed to delete schedules.");
            return;
        }

        if (!userId || !version?.effectiveFrom) {
            return;
        }

        if (!window.confirm("Delete the schedule that starts " + fmt(version.effectiveFrom) + "?")) {
            return;
        }

        setBusy(true);
        setError(null);

        try {
            await api.schedule.scheduleDelete(userId, version.effectiveFrom);

            setMessage("Version deleted.");
            await load();
        } catch (e) {
            setError(await errorText(e));
        } finally {
            setBusy(false);
        }
    }

    const total = sumHours(DAYS.map((d) => dayHours(form[d])));

    return (
        <main className="schedule">
            <Link to="/employees">← All employees</Link>

            <section className="schedule-card">
                <h1>Work schedule</h1>

                <p className="schedule-sub">
                    Working hours per week
                </p>

                <div className="schedule-nav">
                    <button
                        type="button"
                        className="schedule-btn schedule-btn--ghost"
                        aria-label="Previous week"
                        onClick={() => goWeek(-7)}
                    >
                        ←
                    </button>

                    <div className="schedule-week">
                        <strong>
                            {week ? `Week ${week.week}, ${week.year}` : "Loading…"}
                        </strong>

                        <span>
                            {week ? `${fmt(week.monday)} – ${fmt(week.sunday)}` : ""}
                        </span>
                    </div>

                    <button
                        type="button"
                        className="schedule-btn schedule-btn--ghost"
                        aria-label="Next week"
                        onClick={() => goWeek(7)}
                    >
                        →
                    </button>

                    <input
                        type="date"
                        className="schedule-input"
                        value={date}
                        onChange={(e) => e.target.value && go(e.target.value)}
                    />
                </div>

                {version && <p className="schedule-range">{rangeText(version)}</p>}

                <div className="schedule-changes">
                    <button
                        type="button"
                        className="schedule-btn schedule-btn--ghost"
                        disabled={!version?.effectiveFrom}
                        onClick={goPreviousChange}
                    >
                        ← Previous change
                    </button>

                    <button
                        type="button"
                        className="schedule-btn schedule-btn--ghost"
                        disabled={!version?.validUntil}
                        onClick={goNextChange}
                    >
                        Next change →
                    </button>
                </div>

                <form
                    className="schedule-form"
                    noValidate
                    onSubmit={(e) => {
                        e.preventDefault();
                        void save();
                    }}
                >
                    <p className="schedule-hint">
                        Start and end time per day. Leave both empty for a day off.
                    </p>

                    <div className="schedule-grid">
                        {DAYS.map((d) => {
                            const bad = dayError(d) !== null;
                            const inputClass = bad
                                ? "schedule-input schedule-input--invalid"
                                : "schedule-input";
                            const hours = sumHours([dayHours(form[d])]);

                            return (
                                <div key={d} className="schedule-field">
                                    <span>{LABELS[d]}</span>

                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 8,
                                            flexWrap: "wrap",
                                        }}
                                    >
                                        <TimeSelect
                                            label={LABELS[d] + " start"}
                                            disabled={!canEdit}
                                            className={inputClass}
                                            invalid={bad}
                                            value={form[d].start}
                                            onChange={(v) => setTime(d, "start", v)}
                                        />

                                        <span>–</span>

                                        <TimeSelect
                                            label={LABELS[d] + " end"}
                                            disabled={!canEdit}
                                            className={inputClass}
                                            invalid={bad}
                                            value={form[d].end}
                                            onChange={(v) => setTime(d, "end", v)}
                                        />

                                        <small style={{ minWidth: 40 }}>
                                            {hours > 0 ? hours + " h" : ""}
                                        </small>

                                        {canEdit && (form[d].start || form[d].end) && (
                                            <button
                                                type="button"
                                                className="schedule-btn schedule-btn--ghost"
                                                aria-label={"Clear " + LABELS[d]}
                                                onClick={() => clearDay(d)}
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <p className="schedule-total">
                        Total per week: <strong>{total} hours</strong>
                    </p>

                    <label className="schedule-field">
                        <span>Valid from</span>

                        <input
                            type="date"
                            className="schedule-input"
                            value={validFrom}
                            disabled={!canEdit}
                            onChange={(e) => setValidFrom(e.target.value)}
                        />
                    </label>

                    {error && (
                        <p className="schedule-error" role="alert">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p className="schedule-message" role="status">
                            {message}
                        </p>
                    )}

                    <div className="schedule-actions">
                        {canEdit && (
                            <button type="submit" className="schedule-btn" disabled={busy}>
                                Save schedule
                            </button>
                        )}

                        {canEdit && version?.effectiveFrom && (
                            <button
                                type="button"
                                className="schedule-btn schedule-btn--danger"
                                disabled={busy}
                                onClick={() => void removeVersion()}
                            >
                                Delete this version
                            </button>
                        )}
                    </div>
                </form>
            </section>

            {history.length > 0 && (
                <section className="schedule-card">
                    <h2>All versions</h2>

                    <ul className="schedule-history">
                        {history.map((h) => (
                            <li key={h.effectiveFrom}>
                                <button
                                    type="button"
                                    onClick={() => h.effectiveFrom && go(h.effectiveFrom)}
                                >
                                    {rangeText(h)}
                                </button>

                                <span>{sumHours(DAYS.map((d) => dayHours(h.times[d]))) } h / week</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </main>
    );
}