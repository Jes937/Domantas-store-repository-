import { useState } from "react";
import { Roles } from "../api/Api";
import type { UserSummary } from "../api/Api";
import { api } from "../api/client";

const DOMAIN = "@businessesbjerg.com";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"] as const;
type Day = (typeof DAYS)[number];
type WeekTimes = Record<Day, { start: string; end: string }>;

// Every 15 minutes: "00:00", "00:15", ... "23:45"
const TIMES = Array.from({ length: 96 }, (_, i) =>
    `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`
);

type Props = {
    onClose: () => void;
    onCreated: (user: UserSummary) => void;
};

// Hours between two "HH:mm" times, 0 if one is empty or the end is not after the start
function hours(start: string, end: string) {
    if (!start || !end) return 0;
    const [sh = 0, sm = 0] = start.split(":").map(Number);
    const [eh = 0, em = 0] = end.split(":").map(Number);
    const minutes = eh * 60 + em - (sh * 60 + sm);
    return minutes > 0 ? minutes / 60 : 0;
}

const emptyTimes = (): WeekTimes => ({
    monday: { start: "", end: "" },
    tuesday: { start: "", end: "" },
    wednesday: { start: "", end: "" },
    thursday: { start: "", end: "" },
    friday: { start: "", end: "" },
});

// A dropdown with fixed times in 15 minute steps
function TimeSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    return (
        <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
            <option value="">--:--</option>
            {TIMES.map(t => (
                <option key={t} value={t}>{t}</option>
            ))}
        </select>
    );
}

// Side panel where the system owner creates a new employee
export function AddEmployeePanel({ onClose, onCreated }: Props) {
    const [name, setName] = useState("");
    const [emailStart, setEmailStart] = useState("");
    const [role, setRole] = useState<Roles>(Roles.Employee);
    const [password, setPassword] = useState("");
    const [times, setTimes] = useState<WeekTimes>(emptyTimes());
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    function setTime(day: Day, part: "start" | "end", value: string) {
        setTimes({ ...times, [day]: { ...times[day], [part]: value } });
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);

        // Quick checks in the browser before we call the API
        if (!name.trim()) {
            setError("Enter the full name.");
            return;
        }
        if (!/^[a-zA-Z0-9._-]+$/.test(emailStart.trim())) {
            setError(`Enter the part of the email before ${DOMAIN}.`);
            return;
        }
        if (password.length < 8) {
            setError("The first password must be at least 8 characters.");
            return;
        }
        for (const day of DAYS) {
            const { start, end } = times[day];
            if (!start && !end) continue; // day off
            if (hours(start, end) === 0) {
                setError(`Check the times on ${day}: fill in both, and the end must be after the start.`);
                return;
            }
        }
        if (!DAYS.some(day => hours(times[day].start, times[day].end) > 0)) {
            setError("Add the work schedule for at least one day.");
            return;
        }

        setSaving(true);
        try {
            const res = await api.user.userCreate({
                userName: name.trim(),
                email: emailStart.trim().toLowerCase() + DOMAIN,
                password,
                role,
            });

            // Same call as the schedule page, starting today. Empty times = day off.
            const day = (d: Day) => ({ start: times[d].start || null, end: times[d].end || null });
            await api.schedule.scheduleSave(
                res.data.userId!,
                new Date().toLocaleDateString("sv-SE"),
                {
                    monday: day("monday"),
                    tuesday: day("tuesday"),
                    wednesday: day("wednesday"),
                    thursday: day("thursday"),
                    friday: day("friday"),
                    saturday: { start: null, end: null },
                    sunday: { start: null, end: null },
                }
            );

            onCreated(res.data);
        } catch (err) {
            // The server sends the reason as plain text, e.g. "A user with this email already exists"
            let message = "";
            try {
                message = await (err as Response).text();
            } catch {
                // Not a response from the server, e.g. the API is not running
            }
            setError(message || "Could not create the employee.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="panel-backdrop" onClick={onClose}>
            <form
                className="side-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-title"
                onSubmit={handleSubmit}
                onClick={e => e.stopPropagation()}
            >
                <div className="side-panel-header">
                    <div>
                        <h2 id="add-title">Add employee</h2>
                        <p>They log in with their work email.</p>
                    </div>
                    <button type="button" className="btn" onClick={onClose} aria-label="Close">✕</button>
                </div>

                <div className="side-panel-body">
                    {error && <p className="alert" role="alert">{error}</p>}

                    <div className="field">
                        <label htmlFor="new-name">Full name</label>
                        <input id="new-name" autoComplete="off" value={name}
                               onChange={e => setName(e.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="new-email">Work email</label>
                        <div className="email-input">
                            <input id="new-email" autoComplete="off" placeholder="firstname" value={emailStart}
                                   onChange={e => setEmailStart(e.target.value)} />
                            <span>{DOMAIN}</span>
                        </div>
                    </div>

                    <div className="field">
                        <label htmlFor="new-role">Role</label>
                        <select id="new-role" value={role}
                                onChange={e => setRole(Number(e.target.value) as Roles)}>
                            <option value={Roles.Employee}>Employee</option>
                            <option value={Roles.Accountant}>Accountant</option>
                            <option value={Roles.SystemOwner}>System owner</option>
                        </select>
                    </div>

                    <div className="field">
                        <label htmlFor="new-password">First password</label>
                        <input id="new-password" type="password" autoComplete="new-password" value={password}
                               onChange={e => setPassword(e.target.value)} />
                    </div>

                    <div className="field">
                        <label>Work schedule</label>
                        <small>Choose a start and end time per day. Leave both empty for a day off.</small>
                        {DAYS.map(day => (
                            <div key={day} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                                <span style={{ width: 90, textTransform: "capitalize" }}>{day}</span>
                                <TimeSelect label={`${day} start`} value={times[day].start}
                                            onChange={v => setTime(day, "start", v)} />
                                <span>–</span>
                                <TimeSelect label={`${day} end`} value={times[day].end}
                                            onChange={v => setTime(day, "end", v)} />
                                <small>{hours(times[day].start, times[day].end)} h</small>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="side-panel-footer">
                    <button type="button" className="btn" onClick={onClose}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? "Creating..." : "Create employee"}
                    </button>
                </div>
            </form>
        </div>
    );
}