import { useEffect, useState } from "react";
import { api, errorText } from "../api/client";
import type { AccountBalance, EmployeeBalance } from "../api/Api";

function niceDate(iso?: string | null) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function h(value?: number) {
    return (value ?? 0).toFixed(2);
}

function expiresSoon(balance?: AccountBalance) {
    if (!balance?.expiresOn || !balance.expiringHours) return false;
    const days = (new Date(balance.expiresOn).getTime() - Date.now()) / 86_400_000;
    return days <= 60;
}

function expiry(balance?: AccountBalance) {
    return balance?.expiresOn
        ? `${h(balance.expiringHours)} h on ${niceDate(balance.expiresOn)}`
        : "–";
}

export function BalancesPage() {
    const [rows, setRows] = useState<EmployeeBalance[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.balance.balanceGetAll()
            .then(res => setRows(res.data))
            .catch(async err => setError(await errorText(err, "Could not load balances.")));
    }, []);

    const active = rows.filter(r => r.isActive);
    const leavers = rows.filter(r => !r.isActive);

    return (
        <section>
            <div className="page-header">
                <h1>Balances</h1>
                <p>Every employee's holiday in hours, and what expires soon.</p>
            </div>

            {error && <p className="alert" role="alert">{error}</p>}

            <div className="card" style={{ padding: 0, overflowX: "auto" }}>
                <table className="table">
                    <thead>
                    <tr>
                        <th>Employee</th>
                        <th>Weeks 1–5</th>
                        <th>Next expiry</th>
                        <th>6th week</th>
                        <th>Next expiry</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {active.map(r => (
                        <tr key={r.userId}>
                            <td>{r.userName}</td>
                            <td className="mono">{h(r.week1To5?.hours)} h</td>
                            <td>{expiry(r.week1To5)}</td>
                            <td className="mono">{h(r.week6?.hours)} h</td>
                            <td>{expiry(r.week6)}</td>
                            <td>
                                {/* Flag: must be taken, transferred or paid out */}
                                {(expiresSoon(r.week1To5) || expiresSoon(r.week6)) && (
                                    <span className="badge badge-pending">Take, transfer or pay out</span>
                                )}
                                {(r.week1To5?.hours ?? 0) < 0 && (
                                    <span className="badge badge-rejected">Holiday debt</span>
                                )}
                            </td>
                        </tr>
                    ))}
                    {active.length === 0 && !error && (
                        <tr><td colSpan={6}>No employees.</td></tr>
                    )}
                    </tbody>
                </table>
            </div>

            {leavers.length > 0 && (
                <div className="card" style={{ marginTop: 24, padding: 0, overflowX: "auto" }}>
                    <h2 style={{ padding: "20px 24px 0" }}>Left the company</h2>
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Left on</th>
                            <th>Weeks 1–5</th>
                            <th>6th week</th>
                            <th>To settle</th>
                        </tr>
                        </thead>
                        <tbody>
                        {leavers.map(r => {
                            const total = (r.week1To5?.hours ?? 0) + (r.week6?.hours ?? 0);
                            return (
                                <tr key={r.userId}>
                                    <td>{r.userName}</td>
                                    <td>{niceDate(r.endDate)}</td>
                                    <td className="mono">{h(r.week1To5?.hours)} h</td>
                                    <td className="mono">{h(r.week6?.hours)} h</td>
                                    <td>
                                        {total >= 0
                                            ? <span className="badge badge-pending">{h(total)} h with final salary</span>
                                            : <span className="badge badge-rejected">{h(-total)} h holiday debt</span>}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}