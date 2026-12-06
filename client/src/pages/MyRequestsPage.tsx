import { api } from "../api/client";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { HolidayAccount, RequestStatus } from "../api/Api";
import type { HolidayRequestSummary } from "../api/Api";
import { useDialog } from "../components/useDialog";

async function errorText(err: unknown, fallback: string) {
    return err instanceof Response ? await err.text() : fallback;
}

// "2026-12-21" -> "Mon 21 Dec 2026"
function niceDate(iso?: string) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-GB", {
        weekday: "short", day: "numeric", month: "short", year: "numeric",
    });
}

// Coloured label for each status
const STATUS_BADGE: Record<RequestStatus, { label: string; className: string }> = {
    [RequestStatus.Pending]: { label: "Pending", className: "badge badge-pending" },
    [RequestStatus.Approved]: { label: "Approved", className: "badge badge-approved" },
    [RequestStatus.Rejected]: { label: "Rejected", className: "badge badge-rejected" },
    [RequestStatus.Cancelled]: { label: "Cancelled", className: "badge badge-neutral" },
};

export function MyRequestsPage() {
    const [requests, setRequests] = useState<HolidayRequestSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const { confirm, dialog } = useDialog();

    useEffect(() => {
        void loadRequests();
    }, []);

    async function loadRequests() {
        try {
            const response = await api.holidayRequest.holidayRequestGetMine();
            // Newest holiday first
            setRequests([...response.data].sort((a, b) =>
                (b.startDate ?? "").localeCompare(a.startDate ?? "")));
            setError(null);
        } catch {
            setError("Could not load holiday requests.");
        } finally {
            setLoading(false);
        }
    }

    async function cancel(request: HolidayRequestSummary) {
        const period = `${niceDate(request.startDate)} – ${niceDate(request.endDate)}`;

        const ok = await confirm({
            title: "Cancel this request?",
            message: <>{period} · {(request.hours ?? 0).toFixed(2)} hours</>,
            confirmLabel: "Cancel request",
            cancelLabel: "Keep it",
            danger: true,
        });
        if (!ok) return;

        setCancellingId(request.requestId ?? null);
        setActionError(null);
        setNotice(null);

        try {
            await api.holidayRequest.holidayRequestCancel(request.requestId!);
            setNotice(`The request for ${period} is cancelled.`);
        } catch (err) {
            setActionError(await errorText(err, "Could not cancel the request."));
        } finally {
            setCancellingId(null);
        }

        await loadRequests();
    }

    function hasStarted(startDate?: string) {
        return !!startDate && startDate <= new Date().toLocaleDateString("sv-SE");
    }

    return (
        <section>
            {dialog}
            <div className="page-header page-header-row">
                <div>
                    <h1>My requests</h1>
                    <p>Follow your holiday requests and see their status.</p>
                </div>
                <Link to="/apply" className="btn btn-primary btn-link">+ Apply for holiday</Link>
            </div>

            {error && <p className="alert" role="alert">{error}</p>}
            {actionError && <p className="alert" role="alert">{actionError}</p>}
            {notice && <p className="notice" role="status">{notice}</p>}

            <div className="card" style={{ padding: 0, overflowX: "auto" }}>
                {loading && <p className="card-empty">Loading…</p>}

                {!loading && !error && requests.length === 0 && (
                    <p className="card-empty">
                        No holiday requests yet. <Link to="/apply">Apply for holiday</Link>
                    </p>
                )}

                {!loading && !error && requests.length > 0 && (
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Dates</th>
                            <th>Account</th>
                            <th>Hours</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {requests.map(request => {
                            const badge = request.status !== undefined ? STATUS_BADGE[request.status] : undefined;
                            const isPending = request.status === RequestStatus.Pending;

                            return (
                                <tr key={request.requestId}>
                                    <td>
                                        <strong>{niceDate(request.startDate)}</strong>
                                        <span className="muted"> – {niceDate(request.endDate)}</span>
                                        {request.reason && (
                                            <div className="request-reason">Reason: {request.reason}</div>
                                        )}
                                    </td>
                                    <td>{request.account === HolidayAccount.Week6 ? "6th week" : "Weeks 1–5"}</td>
                                    <td className="mono">{(request.hours ?? 0).toFixed(2)}</td>
                                    <td>{badge && <span className={badge.className}>{badge.label}</span>}</td>
                                    <td style={{ textAlign: "right" }}>
                                        {isPending && !hasStarted(request.startDate) && (
                                            <button
                                                type="button"
                                                className="btn btn-small"
                                                disabled={cancellingId !== null}
                                                onClick={() => cancel(request)}
                                            >
                                                {cancellingId === request.requestId ? "Cancelling…" : "Cancel"}
                                            </button>
                                        )}
                                        {isPending && hasStarted(request.startDate) && (
                                            <small className="muted">Has started</small>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}