import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Roles } from "../api/Api";
import type { UserSummary } from "../api/Api";
import { api } from "../api/client";
import { getCurrentUser } from "../auth";
import { AddEmployeePanel } from "../components/AddEmployeePanel";

type DayTimes = {
    start: string | null;
    end: string | null;
};

type Version = {
    effectiveFrom: string | null;
    validUntil: string | null;
    times: Record<string, DayTimes>;
};
type SchedulesByUser = Record<string, Version[]>;

const WEEKDAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function toIsoDate(date: Date) {
    return date.toLocaleDateString("sv-SE"); // YYYY-MM-DD
}

function getMonday(date: Date) {
    const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return monday;
}

function getWeekDays(monday: Date) {
    return Array.from(
        { length: 7 },
        (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    );
}

function findActiveVersion(versions: Version[], date: Date) {
    const isoDate = toIsoDate(date);
    const started = versions.filter(v => v.effectiveFrom && v.effectiveFrom <= isoDate);

    if (started.length === 0) return null;

    return started.reduce((newest, v) => (v.effectiveFrom! > newest.effectiveFrom! ? v : newest));
}

function toMinutes(time: string | null | undefined) {
    if (!time) return null;

    const [h = NaN, m = NaN] = time.split(":").map(Number);

    if (Number.isNaN(h) || Number.isNaN(m)) {
        return null;
    }

    return h * 60 + m;
}

function getHoursOn(versions: Version[], date: Date) {
    const version = findActiveVersion(versions, date);
    const weekday = WEEKDAY_KEYS[date.getDay()];

    if (!version || !weekday) {
        return 0;
    }

    const day = version.times?.[weekday];

    if (!day) {
        return 0;
    }

    const start = toMinutes(day.start);
    const end = toMinutes(day.end);

    if (start === null || end === null || end <= start) {
        return 0;
    }

    return (end - start) / 60;
}

const weekdayName = (day: Date) => day.toLocaleDateString("en-GB", { weekday: "short" });
const isWeekend = (day: Date) => day.getDay() === 0 || day.getDay() === 6;

function WeekPicker({ first, last, onMove }: { first: Date; last: Date; onMove: (weeks: number) => void }) {
    const format = (d: Date) =>
        d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

    return (
        <div className="week-picker">
            <button type="button" className="btn" aria-label="Previous week" onClick={() => onMove(-1)}>←</button>
            <span className="week-picker-label">{format(first)} – {format(last)}</span>
            <button type="button" className="btn" aria-label="Next week" onClick={() => onMove(1)}>→</button>
        </div>
    );
}

function HeaderRow({ days }: { days: Date[] }) {
    return (
        <tr>
            <th>Employee</th>
            {days.map(day => (
                <th key={toIsoDate(day)} className={isWeekend(day) ? "week-cell weekend" : "week-cell"}>
                    <span className="week-day">{weekdayName(day)}</span>
                    <span className="week-date">{day.getDate()}</span>
                </th>
            ))}
            <th className="week-cell">Total</th>
        </tr>
    );
}

function EmployeeRow({ employee, versions, days }: { employee: UserSummary; versions: Version[]; days: Date[] }) {
    const hours = days.map(day => getHoursOn(versions, day));
    const total = hours.reduce((sum, h) => sum + h, 0);

    return (
        <tr>
            <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{employee.userName}</td>
            {days.map((day, i) => (
                <td key={toIsoDate(day)} className={isWeekend(day) ? "week-cell weekend" : "week-cell"}>
                    {hours[i] ? <span className="week-hours">{hours[i]}</span> : <span className="week-empty">–</span>}
                </td>
            ))}
            <td className="week-cell week-total">{total ? `${total} h` : "–"}</td>
        </tr>
    );
}

function EmployeesCalendar({ employees }: { employees: UserSummary[] }) {
    const [monday, setMonday] = useState(() => getMonday(new Date()));
    const [schedules, setSchedules] = useState<SchedulesByUser>({});

    // Load every employees schedule
    useEffect(() => {
        async function loadSchedules() {
            const result: SchedulesByUser = {};

            for (const employee of employees) {
                try {
                    const response = await api.schedule.scheduleGetHistory(employee.userId!);
                    result[employee.userId!] = response.data as Version[];
                } catch {
                    result[employee.userId!] = []; // one failure only blanks that person
                }
            }

            setSchedules(result);
        }

        void loadSchedules();
    }, [employees]);

    function moveWeek(weeks: number) {
        setMonday(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + weeks * 7));
    }

    const days = getWeekDays(monday);

    return (
        <section className="card" style={{ marginTop: 20, padding: 0, overflow: "hidden" }}>
            <div className="week-header">
                <div>
                    <h2 style={{ margin: 0 }}>Work schedules this week</h2>
                    <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Hours per day for everyone</span>
                </div>
                <WeekPicker
                    first={monday}
                    last={new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)}
                    onMove={moveWeek}
                />
            </div>
            <div style={{ overflowX: "auto" }}>
                <table className="table">
                    <thead>
                    <HeaderRow days={days} />
                    </thead>
                    <tbody>
                    {employees.map(employee => (
                        <EmployeeRow
                            key={employee.userId}
                            employee={employee}
                            versions={schedules[employee.userId!] ?? []}
                            days={days}
                        />
                    ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export function EmployeesPage() {
    const [employees, setEmployees] = useState<UserSummary[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [panelOpen, setPanelOpen] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    // Deactivate / activate with a confirm popup
    const [pending, setPending] = useState<UserSummary | null>(null);
    const [saving, setSaving] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    const currentRole = getCurrentUser()?.role;

    const isSystemOwner = currentRole === "SystemOwner";
    const isEmployee = currentRole === "Employee";

    // useMemo keeps the arrays stable, so EmployeesCalendar doesn't reload on every render
    const activeEmployees = useMemo(() => employees.filter(e => e.isActive), [employees]);

    const deactivatedEmployees = useMemo(
        () =>
            employees
                .filter(e => !e.isActive)
                .sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? "")), // newest first
        [employees]
    );

    useEffect(() => {
        api.user.userGetAll()
            .then(res => setEmployees(res.data))
            .catch(err => {
                const status = (err as { status?: number }).status;
                if (status === 401) setError("You need to log in to see this page.");
                else if (status === 403) setError("Only the accountant or the system owner can see employees.");
                else setError("Could not load the employees.");
            });
    }, []);

    // Called by the panel when the API
    function handleCreated(user: UserSummary) {
        setPanelOpen(false);
        setNotice(`${user.userName} is created and can log in as ${user.email}.`);
        // Add the new person to the list
        setEmployees(previous => [...previous, user]);
    }

    async function confirmToggle() {
        if (!pending) return;

        const activate = !pending.isActive;
        setSaving(true);
        setActionError(null);

        try {
            if (activate) await api.user.userActivate(pending.userId!);
            else await api.user.userDelete(pending.userId!);

            setEmployees(previous =>
                previous.map(e => (e.userId === pending.userId ? { ...e, isActive: activate } : e))
            );
        } catch (err) {
            const status = (err as { status?: number }).status;

            setActionError(
                status === 409 && pending.role !== undefined
                    ? `There is already an active ${Roles[pending.role]} account, so ${pending.userName} can't be activated.`
                    : `Could not ${activate ? "activate" : "deactivate"} ${pending.userName}.`
            );
        } finally {
            setSaving(false);
            setPending(null);
        }
    }

    return (
        <section>
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-end",
                    justifyContent: "space-between",
                    gap: 16
                }}
            >
                {isSystemOwner && (
                    <div className="page-header">
                        <h1>Employees</h1>
                        <p>
                            Everyone with an account at Business Esbjerg.
                            Open a person to see their work schedule.
                        </p>
                    </div>
                )}

                {isSystemOwner && (
                    <button
                        className="btn btn-primary"
                        style={{ marginBottom: 24 }}
                        onClick={() => setPanelOpen(true)}
                    >
                        + Add employee
                    </button>
                )}
            </div>
            {notice && (
                <p className="badge badge-approved" role="status"
                   style={{ display: "block", padding: "10px 12px", borderRadius: 10, fontSize: 14, marginBottom: 16 }}>
                    {notice}
                </p>
            )}

            {error && <p className="alert" role="alert">{error}</p>}
            {actionError && <p className="alert" role="alert">{actionError}</p>}

            {!error && !isEmployee && (
                <div className="card" style={{ padding: 0, overflowX: "auto" }}>
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Name</th>
                            <th>Work email</th>
                            <th>Role</th>
                            <th>Started</th>
                            <th>Work schedule</th>
                            {isSystemOwner && <th>Account</th>}
                        </tr>
                        </thead>
                        <tbody>
                        {activeEmployees.map(employee => (
                            <tr key={employee.userId}>
                                <td style={{ fontWeight: 600 }}>{employee.userName}</td>
                                <td>{employee.email}</td>
                                <td>{employee.role !== undefined ? Roles[employee.role] : "–"}</td>
                                <td>{employee.startDate ?? "–"}</td>
                                <td>
                                    <Link to={`/users/${employee.userId}/schedule`}>Open</Link>
                                </td>
                                {isSystemOwner && (
                                    <td>
                                        {/* there is only one system owner, and it is the logged-in user */}
                                        {employee.role !== Roles.SystemOwner && (
                                            <button type="button" className="btn" onClick={() => setPending(employee)}>
                                                Deactivate
                                            </button>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}

            {!error && !isEmployee && (
                <section style={{ marginTop: 20 }}>
                    <h2>Deactivated employees</h2>
                    <div className="card" style={{ padding: 0, overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                            <tr>
                                <th>Name</th>
                                <th>Work email</th>
                                <th>Role</th>
                                <th>Started</th>
                                {isSystemOwner && <th>Account</th>}
                            </tr>
                            </thead>
                            <tbody>
                            {deactivatedEmployees.length === 0 && (
                                <tr>
                                    <td colSpan={isSystemOwner ? 5 : 4}>No deactivated employees.</td>
                                </tr>
                            )}
                            {deactivatedEmployees.map(employee => (
                                <tr key={employee.userId}>
                                    <td style={{ fontWeight: 600 }}>{employee.userName}</td>
                                    <td>{employee.email}</td>
                                    <td>{employee.role !== undefined ? Roles[employee.role] : "–"}</td>
                                    <td>{employee.startDate ?? "–"}</td>
                                    {isSystemOwner && (
                                        <td>
                                            <button type="button" className="btn" onClick={() => setPending(employee)}>
                                                Activate
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {!error && <EmployeesCalendar employees={activeEmployees} />}

            {panelOpen && (
                <AddEmployeePanel onClose={() => setPanelOpen(false)} onCreated={handleCreated} />
            )}

            {pending && (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => !saving && setPending(null)}
                    style={{
                        position: "fixed", inset: 0, zIndex: 50,
                        background: "rgba(0, 0, 0, 0.45)",
                        display: "grid", placeItems: "center"
                    }}
                >
                    <div className="card" style={{ maxWidth: 420, padding: 24 }} onClick={e => e.stopPropagation()}>
                        <h2 style={{ marginTop: 0 }}>
                            {pending.isActive ? "Deactivate" : "Activate"} {pending.userName}?
                        </h2>
                        <p>
                            {pending.isActive
                                ? "They will no longer be able to log in. You can activate them again later."
                                : "They will be able to log in again."}
                        </p>
                        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                            <button type="button" className="btn" disabled={saving} onClick={() => setPending(null)}>
                                Cancel
                            </button>
                            <button type="button" className="btn btn-primary" disabled={saving} onClick={confirmToggle}>
                                {pending.isActive ? "Deactivate" : "Activate"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}