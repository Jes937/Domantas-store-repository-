import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { api } from "../api/client";
import { type TeamCalendarEmployee } from "../api/Api";

function sameDay(a: Date, b: Date) {
    return a.getTime() === b.getTime();
}

function legendDot(color: string): CSSProperties {
    return {
        display: "inline-block",
        width: 12,
        height: 12,
        borderRadius: 3,
        background: color,
        marginRight: 6,
        verticalAlign: "middle",
    };
}

export function TeamCalendarPage() {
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
            // Adjust to the signature your generated client has for the query params
            const response = await api.holidayRequest.holidayRequestGetCalendar({
                year: month.getFullYear(),
                month: month.getMonth() + 1,
            });

            setEmployees(response.data);
            setError(null);
        } catch {
            setError("Could not load holiday calendar.");
        } finally {
            setLoading(false);
        }
    }

    // All days in the shown month
    const days = useMemo(() => {
        const count = new Date(
            month.getFullYear(),
            month.getMonth() + 1,
            0
        ).getDate();

        return Array.from(
            { length: count },
            (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)
        );
    }, [month]);

    // Number of employees on holiday per day (index matches days)
    const absentPerDay = useMemo(
        () =>
            days.map(
                (_, i) =>
                    employees.filter((e) => e.days?.[i]?.isHoliday).length
            ),
        [days, employees]
    );

    function changeMonth(delta: number) {
        setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const monthLabel = month.toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
    });

    const cellStyle = (day: Date): CSSProperties => ({
        minWidth: 52,
        textAlign: "center",
        padding: "4px 2px",
        fontSize: 12,
        background:
            day.getDay() === 0 || day.getDay() === 6
                ? "rgba(0,0,0,0.05)"
                : undefined,
        outline: sameDay(day, today) ? "2px solid #2563eb" : undefined,
        outlineOffset: -2,
    });

    return (
        <section>
            <div className="page-header">
                <h1>Holiday calendar</h1>
                <p>Work schedules and approved holidays for all employees.</p>
            </div>

            <div className="card">
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        marginBottom: 12,
                    }}
                >
                    <button type="button" onClick={() => changeMonth(-1)}>
                        ←
                    </button>
                    <strong style={{ minWidth: 140, textAlign: "center" }}>
                        {monthLabel}
                    </strong>
                    <button type="button" onClick={() => changeMonth(1)}>
                        →
                    </button>
                </div>

                {loading && <p>Loading...</p>}

                {error && (
                    <p className="alert" role="alert">
                        {error}
                    </p>
                )}

                {!loading && !error && employees.length === 0 && (
                    <p>No employees found.</p>
                )}

                {!loading && !error && employees.length > 0 && (
                    <>
                        <div style={{ overflowX: "auto" }}>
                            <table
                                className="table"
                                style={{ borderCollapse: "collapse" }}
                            >
                                <thead>
                                <tr>
                                    <th style={{ textAlign: "left", minWidth: 140 }}>
                                        Employee
                                    </th>
                                    {days.map((day) => (
                                        <th key={day.getTime()} style={cellStyle(day)}>
                                            {day.getDate()}
                                        </th>
                                    ))}
                                </tr>
                                </thead>

                                <tbody>
                                {employees.map((employee) => (
                                    <tr key={employee.userId}>
                                        <td>{employee.userName ?? ""}</td>
                                        {days.map((day, i) => {
                                            const entry = employee.days?.[i];
                                            const working = !!entry?.start && !!entry?.end;
                                            const holiday = !!entry?.isHoliday;

                                            let title: string | undefined;
                                            if (holiday) {
                                                title = `${employee.userName} is on holiday`;
                                            } else if (working) {
                                                title = `Works ${entry?.start} - ${entry?.end}`;
                                            }

                                            return (
                                                <td
                                                    key={day.getTime()}
                                                    style={cellStyle(day)}
                                                    title={title}
                                                >
                                                    {holiday && (
                                                        <div
                                                            style={{
                                                                height: 28,
                                                                borderRadius: 3,
                                                                background: "#2563eb",
                                                            }}
                                                        />
                                                    )}

                                                    {!holiday && working && (
                                                        <div
                                                            style={{
                                                                borderRadius: 3,
                                                                background: "#bbf7d0",
                                                                fontSize: 11,
                                                                lineHeight: 1.2,
                                                                padding: "2px 0",
                                                            }}
                                                        >
                                                            {entry?.start}
                                                            <br />
                                                            {entry?.end}
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                                </tbody>

                                <tfoot>
                                <tr>
                                    <th style={{ textAlign: "left" }}>Absent</th>
                                    {days.map((day, i) => {
                                        const count = absentPerDay[i] ?? 0;
                                        return (
                                            <td
                                                key={day.getTime()}
                                                style={{
                                                    ...cellStyle(day),
                                                    fontWeight: 600,
                                                    color:
                                                        count > 0 ? "#b91c1c" : "#9ca3af",
                                                }}
                                            >
                                                {count}
                                            </td>
                                        );
                                    })}
                                </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                gap: 16,
                                marginTop: 12,
                                fontSize: 12,
                            }}
                        >
                            <span>
                                <span style={legendDot("#bbf7d0")} /> Working (start / end)
                            </span>
                            <span>
                                <span style={legendDot("#2563eb")} /> Holiday
                            </span>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}