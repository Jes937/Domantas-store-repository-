import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { api } from "../api/client";
import { type TeamCalendarEmployee } from "../api/Api";
import { getCurrentUser } from "../auth";

function sameDay(a: Date, b: Date) {
    return a.getTime() === b.getTime();
}

function isWeekend(day: Date) {
    return day.getDay() === 0 || day.getDay() === 6;
}

// "Sofie Jensen" -> "SJ"
function initials(name?: string) {
    return (name ?? "?")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0]!.toUpperCase())
        .join("");
}

// Turns single holiday days into bars: Mon–Fri becomes one bar,
// and a holiday that goes over a weekend stays one bar too
function holidayBars(employee: TeamCalendarEmployee, days: Date[]) {
    const bars: { from: number; to: number }[] = [];
    let current: { from: number; to: number } | null = null;

    days.forEach((day, i) => {
        if (employee.days?.[i]?.isHoliday) {
            if (current) current.to = i;
            else current = { from: i, to: i };
        } else if (current && !isWeekend(day)) {
            bars.push(current);
            current = null;
        }
    });

    if (current) bars.push(current);
    return bars;
}

// ---------- The page ----------

export function TeamCalendarPage() {
    const me = getCurrentUser();
    const [employees, setEmployees] = useState<TeamCalendarEmployee[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [month, setMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [month]);

    async function load() {
        setLoading(true);
        try {
            const response = await api.holidayRequest.holidayRequestGetCalendar({
                year: month.getFullYear(),
                month: month.getMonth() + 1,
            });

            // Me first, then everyone else by name
            const sorted = [...response.data].sort((a, b) => {
                if (a.userId === me?.id) return -1;
                if (b.userId === me?.id) return 1;
                return (a.userName ?? "").localeCompare(b.userName ?? "");
            });

            setEmployees(sorted);
            setError(null);
        } catch {
            setError("Could not load holiday calendar.");
        } finally {
            setLoading(false);
        }
    }

    // All days in the shown month
    const days = useMemo(() => {
        const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        return Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1));
    }, [month]);

    // Number of employees on holiday per day (index matches days)
    const absentPerDay = useMemo(
        () => days.map((_, i) => employees.filter(e => e.days?.[i]?.isHoliday).length),
        [days, employees]
    );

    function changeMonth(delta: number) {
        setMonth(m => new Date(m.getFullYear(), m.getMonth() + delta, 1));
    }

    function goToToday() {
        const now = new Date();
        setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    const awayToday = days.findIndex(d => sameDay(d, today));

    // Name column + one column per day (every row uses the same columns)
    const gridStyle: CSSProperties = {
        gridTemplateColumns: `200px repeat(${days.length}, minmax(30px, 1fr))`,
    };

    // Background class for a day column
    function dayClass(day: Date) {
        if (sameDay(day, today)) return "cal-cell cal-today";
        if (isWeekend(day)) return "cal-cell cal-weekend";
        return "cal-cell";
    }

    return (
        <section>
            <div className="page-header">
                <h1>Team calendar</h1>
                <p>See who is away and how many are at work each day. Everyone can see planned holiday.</p>
            </div>

            <div className="card cal-card">
                {/* Month picker + legend */}
                <div className="cal-toolbar">
                    <div className="cal-nav">
                        <button type="button" className="btn cal-arrow" aria-label="Previous month"
                                onClick={() => changeMonth(-1)}>←</button>
                        <strong>{monthLabel}</strong>
                        <button type="button" className="btn cal-arrow" aria-label="Next month"
                                onClick={() => changeMonth(1)}>→</button>
                        <button type="button" className="btn btn-small" onClick={goToToday}>Today</button>
                    </div>

                    <div className="legend">
                        <span><i className="cal-legend-holiday" />On holiday</span>
                        <span><i className="cal-legend-weekend" />Weekend</span>
                        <span><i className="cal-legend-today" />Today</span>
                    </div>
                </div>

                {awayToday >= 0 && !loading && !error && (
                    <p className="cal-summary">
                        Today: <strong>{absentPerDay[awayToday]}</strong> away ·{" "}
                        <strong>{employees.length - (absentPerDay[awayToday] ?? 0)}</strong> at work
                    </p>
                )}

                {loading && <p className="card-empty">Loading…</p>}
                {error && <p className="alert" role="alert">{error}</p>}
                {!loading && !error && employees.length === 0 && <p className="card-empty">No employees found.</p>}

                {!loading && !error && employees.length > 0 && (
                    <div className="cal-scroll">
                        <div className="cal-grid" role="table" aria-label={`Holiday calendar ${monthLabel}`}>
                            {/* Header row: weekday + date */}
                            <div className="cal-row cal-head-row" style={gridStyle} role="row">
                                <div className="cal-name" role="columnheader">Employee</div>
                                {days.map(day => (
                                    <div key={day.getTime()} className={`${dayClass(day)} cal-head`} role="columnheader">
                                        <small>{day.toLocaleDateString("en-GB", { weekday: "narrow" })}</small>
                                        <span>{day.getDate()}</span>
                                    </div>
                                ))}
                            </div>

                            {/* One row per employee */}
                            {employees.map(employee => {
                                const isMe = employee.userId === me?.id;

                                return (
                                    <div key={employee.userId} className={isMe ? "cal-row cal-me" : "cal-row"} style={gridStyle} role="row">
                                        <div className="cal-name" role="rowheader">
                                            <span className="cal-avatar">{initials(employee.userName)}</span>
                                            <span className="cal-person" title={employee.userName}>
                                                <span>{employee.userName}</span>
                                                {isMe && <small>You</small>}
                                            </span>
                                        </div>

                                        {/* Background cells (hover shows working hours) */}
                                        {days.map((day, i) => {
                                            const entry = employee.days?.[i];
                                            const title = entry?.isHoliday
                                                ? `${employee.userName} is on holiday`
                                                : entry?.start && entry?.end
                                                    ? `Works ${entry.start}–${entry.end}`
                                                    : undefined;

                                            return (
                                                <div key={day.getTime()} className={dayClass(day)}
                                                     style={{ gridColumn: i + 2, gridRow: 1 }} title={title} />
                                            );
                                        })}

                                        {/* Holiday bars on top */}
                                        {holidayBars(employee, days).map(bar => (
                                            <div key={bar.from} className="cal-bar"
                                                 style={{ gridColumn: `${bar.from + 2} / ${bar.to + 3}`, gridRow: 1 }}
                                                 title={`${employee.userName}: ${days[bar.from]!.getDate()}.–${days[bar.to]!.getDate()}. ${monthLabel}`}>
                                                {bar.to - bar.from >= 2 && <span>Holiday</span>}
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}

                            {/* Bottom row: how many are away each day */}
                            <div className="cal-row cal-foot" style={gridStyle} role="row">
                                <div className="cal-name" role="rowheader">Away</div>
                                {days.map((day, i) => {
                                    const count = absentPerDay[i] ?? 0;
                                    const share = employees.length ? count / employees.length : 0;
                                    const level = share >= 0.5 ? "cal-count high" : share >= 0.3 ? "cal-count mid" : "cal-count";

                                    return (
                                        <div key={day.getTime()} className={dayClass(day)} style={{ gridColumn: i + 2, gridRow: 1 }}>
                                            {!isWeekend(day) && (
                                                <span className={count > 0 ? level : "cal-count zero"}>{count}</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}