import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { AuditEntry } from "../api/Api";

export function AuditLogPage() {
    const [entries, setEntries] = useState<AuditEntry[]>([]);
    const [error, setError] = useState<string | null>(null);
    
    useEffect(() => {
        api.audit.auditGet().then(res => setEntries(res.data)).catch(() => setError("Could not load activity log."));
    }, []);
    
    return (
        <section>
            <div className="page-header">
                <h1>Activity log</h1>
                <p>Every change in the system: who did what and when. Newest first.</p>
            </div>

            {error && <p className="alert" role="alert">{error}</p>}
                     
            <div className="card" style={{ padding: 0 }}>
                <table className="table">
                    <thead>
                        <tr>
                            <th>When</th>
                            <th>Who</th>
                            <th>What</th>
                            <th>Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((e, i) => (
                            <tr key={i}>
                                <td>{e.time ? new Date(e.time).toLocaleString("en-GB") : ""}</td>
                                <td>{e.userName}</td>
                                <td>{e.action}</td>
                                <td>{e.details}</td>
                            </tr>
                        ))}
                        {entries.length === 0 && !error && (
                            <tr>
                                <td colSpan={4}>Nothing has ben logged yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>         
        </section>
    );
}