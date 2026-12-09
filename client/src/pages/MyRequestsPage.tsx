import { api } from "../api/client";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { HolidayAccount, HolidayObstacleEnum, RequestStatus } from "../api/Api";
import type { HolidayObstacleSummary, HolidayRequestSummary } from "../api/Api";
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
    const [obstacles, setObstacles] = useState<HolidayObstacleSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [obstaclesLoading, setObstaclesLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [obstacleError, setObstacleError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [holidayRequestId, setHolidayRequestId] = useState("");
    const [obstacleType, setObstacleType] = useState(HolidayObstacleEnum.Illness);
    const [obstacleStartDate, setObstacleStartDate] = useState("");
    const [obstacleEndDate, setObstacleEndDate] = useState("");
    const [submittingObstacle, setSubmittingObstacle] = useState(false);
    const { confirm, dialog } = useDialog();

    useEffect(() => {
        void loadRequests();
        void loadObstacles();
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

    async function loadObstacles() {
        try {
            const response = await api.holidayObstacle.holidayObstacleGetMine();
            setObstacles(response.data);
            setObstacleError(null);
        } catch {
            setObstacleError("Could not load holiday obstacle requests.");
        } finally {
            setObstaclesLoading(false);
        }
    }

    async function submitObstacle(e: FormEvent) {
        e.preventDefault();
        setActionError(null);
        setObstacleError(null);
        setNotice(null);

        if (!selectedHoliday) {
            setActionError("Select an approved holiday for this request.");
            return;
        }

        if ((selectedHoliday.endDate && obstacleStartDate > selectedHoliday.endDate)
            || (selectedHoliday.startDate && obstacleEndDate < selectedHoliday.startDate)) {
            setActionError("The obstacle dates must overlap the approved holiday.");
            return;
        }

        setSubmittingObstacle(true);

        try {
            await api.holidayObstacle.holidayObstacleCreate({
                holidayRequestId,
                type: obstacleType,
                startDate: obstacleStartDate,
                endDate: obstacleEndDate,
            });
            setNotice("Holiday obstacle reported. It is waiting for approval.");
            setHolidayRequestId("");
            setObstacleStartDate("");
            setObstacleEndDate("");
            await loadObstacles();
        } catch (err) {
            setActionError(await errorText(err, "Could not submit the holiday obstacle request."));
        } finally {
            setSubmittingObstacle(false);
        }
    }

    function toggleObstacleForm(requestId?: string) {
        if (!requestId) return;

        setHolidayRequestId(current => current === requestId ? "" : requestId);
        setObstacleStartDate("");
        setObstacleEndDate("");
        setObstacleType(HolidayObstacleEnum.Illness);
        setActionError(null);
        setNotice(null);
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

    async function askToCancel(request: HolidayRequestSummary) {
        const period = `${niceDate(request.startDate)} – ${niceDate(request.endDate)}`;

        const ok = await confirm({
            title: "Ask to cancel this holiday?",
            message: <>{period} · {(request.hours ?? 0).toFixed(2)} hours. The accountant decides.</>,
            confirmLabel: "Ask to cancel",
            cancelLabel: "Keep it",
            danger: true,
        });
        if (!ok) return;

        setCancellingId(request.requestId ?? null);
        setActionError(null);
        setNotice(null);

        try {
            await api.holidayRequest.holidayRequestRequestCancel(request.requestId!);
            setNotice(`You have asked to cancel ${period}. The accountant will decide.`);
        } catch (err) {
            setActionError(await errorText(err, "Could not ask to cancel."));
        } finally {
            setCancellingId(null);
        }

        await loadRequests();
    }

    function hasStarted(startDate?: string) {
        return !!startDate && startDate <= new Date().toLocaleDateString("sv-SE");
    }

    const approvedHolidays = requests.filter(request => request.status === RequestStatus.Approved);
    const selectedHoliday = approvedHolidays.find(request => request.requestId === holidayRequestId);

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
            {obstacleError && <p className="alert" role="alert">{obstacleError}</p>}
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
                            <th>Holiday obstacles</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {requests.map(request => {
                            const badge = request.status !== undefined ? STATUS_BADGE[request.status] : undefined;
                            const isPending = request.status === RequestStatus.Pending;
                            const holidayObstacles = obstacles.filter(obstacle => obstacle.holidayRequestId === request.requestId);

                            return (
                                <Fragment key={request.requestId}>
                                <tr>
                                    <td>
                                        <strong>{niceDate(request.startDate)}</strong>
                                        <span className="muted"> – {niceDate(request.endDate)}</span>
                                        {request.reason && (
                                            <div className="request-reason">Reason: {request.reason}</div>
                                        )}
                                    </td>
                                    <td>{request.account === HolidayAccount.Week6 ? "6th week" : "Weeks 1–5"}</td>
                                    <td className="mono">{(request.hours ?? 0).toFixed(2)}</td>
                                    <td>
                                        {badge && <span className={badge.className}>{badge.label}</span>}
                                        {request.cancelRequested && <> <span className="badge badge-pending">Cancel requested</span></>}
                                    </td>
                                    <td>
                                        {holidayObstacles.length > 0 ? (
                                            holidayObstacles.map(obstacle => {
                                                const obstacleBadge = obstacle.status !== undefined
                                                    ? STATUS_BADGE[obstacle.status]
                                                    : undefined;
                                                return (
                                                    <div key={obstacle.holidayObstacleId} style={{ marginBottom: 8 }}>
                                                        <strong>{obstacle.type === HolidayObstacleEnum.Illness ? "Illness" : "Other"}</strong>
                                                        <div>{niceDate(obstacle.startDate)} – {niceDate(obstacle.endDate)}</div>
                                                        {obstacleBadge && <span className={obstacleBadge.className}>{obstacleBadge.label}</span>}
                                                        {obstacle.decisionNote && <div className="request-reason">Reason: {obstacle.decisionNote}</div>}
                                                    </div>
                                                );
                                            })
                                        ) : request.status === RequestStatus.Approved ? (
                                            obstaclesLoading ? <small className="muted">Loading…</small> : <span className="muted">None reported</span>
                                        ) : null}
                                    </td>
                                    <td style={{ textAlign: "right" }}>
                                        {request.status === RequestStatus.Approved && (
                                            <button
                                                type="button"
                                                className="btn btn-small"
                                                disabled={submittingObstacle}
                                                onClick={() => toggleObstacleForm(request.requestId)}
                                            >
                                                {holidayRequestId === request.requestId ? "Close" : "Report obstacle"}
                                            </button>
                                        )}
                                        {request.status === RequestStatus.Approved
                                            && !hasStarted(request.startDate)
                                            && !request.cancelRequested
                                            && !holidayObstacles.some(o => o.status === RequestStatus.Pending || o.status === RequestStatus.Approved) && (
                                                <button
                                                    type="button"
                                                    className="btn btn-small"
                                                    disabled={cancellingId !== null}
                                                    onClick={() => askToCancel(request)}
                                                >
                                                    {cancellingId === request.requestId ? "Sending…" : "Ask to cancel"}
                                                </button>
                                            )}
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
                                {holidayRequestId === request.requestId && (
                                    <tr>
                                        <td colSpan={6}>
                                            <form onSubmit={submitObstacle}>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                                                    <div className="field">
                                                        <label htmlFor={`obstacle-type-${request.requestId}`}>Obstacle type</label>
                                                        <select
                                                            id={`obstacle-type-${request.requestId}`}
                                                            value={obstacleType}
                                                            onChange={(e) => setObstacleType(Number(e.target.value) as HolidayObstacleEnum)}
                                                        >
                                                            <option value={HolidayObstacleEnum.Illness}>Illness</option>
                                                            <option value={HolidayObstacleEnum.Other}>Other</option>
                                                        </select>
                                                    </div>
                                                    <div className="field">
                                                        <label htmlFor={`obstacle-start-${request.requestId}`}>First obstacle day</label>
                                                        <input
                                                            id={`obstacle-start-${request.requestId}`}
                                                            type="date"
                                                            value={obstacleStartDate}
                                                            required
                                                            onChange={(e) => setObstacleStartDate(e.target.value)}
                                                        />
                                                    </div>
                                                    <div className="field">
                                                        <label htmlFor={`obstacle-end-${request.requestId}`}>Last obstacle day</label>
                                                        <input
                                                            id={`obstacle-end-${request.requestId}`}
                                                            type="date"
                                                            value={obstacleEndDate}
                                                            min={obstacleStartDate || undefined}
                                                            required
                                                            onChange={(e) => setObstacleEndDate(e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                                <button type="submit" className="btn btn-primary btn-small" disabled={submittingObstacle}>
                                                    {submittingObstacle ? "Sending…" : "Submit obstacle"}
                                                </button>
                                            </form>
                                        </td>
                                    </tr>
                                )}
                                </Fragment>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}