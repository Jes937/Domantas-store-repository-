import { Fragment, useEffect, useState } from "react";
import { api } from "../api/client";

import { HolidayAccount, HolidayObstacleEnum, RequestStatus, type HolidayObstacleSummary, type PendingHolidayObstacle, type PendingRequest } from "../api/Api";
import { PendingTransfersCard } from "../components/card/PendingTransfersCard";
import { useDialog } from "../components/useDialog";

const MAX_REASON = 500;
const OBSTACLE_STATUS_BADGE: Record<RequestStatus, { label: string; className: string }> = {
    [RequestStatus.Pending]: { label: "Pending", className: "badge badge-pending" },
    [RequestStatus.Approved]: { label: "Approved", className: "badge badge-approved" },
    [RequestStatus.Rejected]: { label: "Rejected", className: "badge badge-rejected" },
    [RequestStatus.Cancelled]: { label: "Cancelled", className: "badge badge-neutral" },
};

// Shows the server's message when it sends one
async function errorText(err: unknown, fallback: string) {
    return err instanceof Response ? await err.text() : fallback;
}

export function ApprovalsPage() {
    const [requests, setRequests] = useState<PendingRequest[]>([]);
    const [obstacles, setObstacles] = useState<PendingHolidayObstacle[]>([]);
    const [allObstacles, setAllObstacles] = useState<HolidayObstacleSummary[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [reason, setReason] = useState("");
    const [rejectingObstacleId, setRejectingObstacleId] = useState<string | null>(null);
    const [obstacleReason, setObstacleReason] = useState("");
    const [approvedRequests, setApprovedRequests] = useState<PendingRequest[]>([]);
    const { prompt, dialog } = useDialog();


    async function load() {
        const [pending, approved, pendingObstacles, obstacleHistory] = await Promise.all([
            api.holidayRequest.holidayRequestGetPending(),
            api.holidayRequest.holidayRequestGetApproved(),
            api.holidayObstacle.holidayObstacleGetPending(),
            api.holidayObstacle.holidayObstacleGetAll(),
        ]);

        setRequests(pending.data);
        setApprovedRequests(approved.data);
        setObstacles(pendingObstacles.data);
        setAllObstacles(obstacleHistory.data);

        // Tell the sidebar badge to update
        window.dispatchEvent(new Event("approvals-changed"));
    }

    useEffect(() => {
        load().catch(() => setError("Could not load requests."));
    }, []);

    async function approve(id: string) {
        setBusy(true);
        setError(null);

        try {
            await api.holidayRequest.holidayRequestApprove(id);
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not save the decision."));
        } finally {
            setBusy(false);
        }
    }

    function startReject(id: string) {
        setRejectingId(id);
        setReason("");
        setError(null);
    }

    function cancelReject() {
        setRejectingId(null);
        setReason("");
        setError(null);
    }
    async function confirmReject() {
        if (!rejectingId) return;

        const text = reason.trim();

        if (text === "") {
            setError("Write a reason, so the employee knows why.");
            return;
        }

        setBusy(true);
        setError(null);

        try {
            await api.holidayRequest.holidayRequestReject(
                rejectingId,
                {
                    reason: text,
                }
            );

            setRejectingId(null);
            setReason("");

            await load();
        } catch (err) {
            setError(await errorText(err, "Could not save the decision."));
        } finally {
            setBusy(false);
        }
    }

    function startRejectObstacle(id: string) {
        setRejectingObstacleId(id);
        setObstacleReason("");
        setError(null);
    }

    function cancelRejectObstacle() {
        setRejectingObstacleId(null);
        setObstacleReason("");
        setError(null);
    }

    async function approveObstacle(id: string) {
        setBusy(true);
        setError(null);

        try {
            await api.holidayObstacle.holidayObstacleApprove(id);
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not save the decision."));
        } finally {
            setBusy(false);
        }
    }

    async function confirmRejectObstacle() {
        if (!rejectingObstacleId) return;

        const text = obstacleReason.trim();

        if (text === "") {
            setError("Write a reason, so the employee knows why.");
            return;
        }

        setBusy(true);
        setError(null);

        try {
            await api.holidayObstacle.holidayObstacleReject(rejectingObstacleId, { reason: text });
            setRejectingObstacleId(null);
            setObstacleReason("");
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not save the decision."));
        } finally {
            setBusy(false);
        }
    }

    async function cancelApproved(r: PendingRequest) {
        const reason = await prompt({
            title: `Cancel holiday for ${r.userName}?`,
            message: <>{r.startDate} – {r.endDate} ({(r.hours ?? 0).toFixed(2)} hours)</>,
            inputLabel: "Reason (the employer must record why)",
            confirmLabel: "Cancel holiday",
            cancelLabel: "Keep it",
            danger: true,
        });
        if (reason === null) return;

        setBusy(true);
        setError(null);

        try {
            await api.holidayRequest.holidayRequestCancelApproved(r.requestId!, { reason });
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not cancel holiday."));
        } finally {
            setBusy(false);
        }
    }

    async function approveCancel(r: PendingRequest) {
        setBusy(true);
        setError(null);

        try {
            await api.holidayRequest.holidayRequestCancelApproved(r.requestId!, { reason: "Cancelled at the employee's request" });
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not cancel holiday."));
        } finally {
            setBusy(false);
        }
    }

    async function rejectCancel(r: PendingRequest) {
        const reason = await prompt({
            title: `Keep the holiday for ${r.userName}?`,
            message: <>{r.startDate} – {r.endDate} ({(r.hours ?? 0).toFixed(2)} hours)</>,
            inputLabel: "Reason",
            confirmLabel: "Keep holiday",
            cancelLabel: "Back",
        });
        if (reason === null) return;

        setBusy(true);
        setError(null);

        try {
            await api.holidayRequest.holidayRequestRejectCancel(r.requestId!, { reason });
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not keep the holiday."));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section>
            {dialog}
            <div className="page-header">
                <h1>Approve holiday</h1>
                <p>Requests waiting for your decision.</p>
            </div>

            {error && <p className="alert" role="alert">{error}</p>}

            {requests.length === 0 ? (
                <p>No requests waiting.</p>
            ) : (
                <div className="card" style={{ padding: 0, overflowX: "auto" }}>
                    <table className="table">
                        <thead>
                        <tr><th>Employee</th><th>From</th><th>To</th><th>Account</th><th>Hours</th><th></th></tr>
                        </thead>
                        <tbody>
                        {requests.map((r) => (
                            <Fragment key={r.requestId}>
                                <tr>
                                    <td>{r.userName}</td>
                                    <td>{r.startDate}</td>
                                    <td>{r.endDate}</td>
                                    <td>{r.account === HolidayAccount.Week6 ? "Week 6" : "Weeks 1-5"}</td>
                                    <td>{(r.hours ?? 0).toFixed(2)}</td>
                                    <td style={{ display: "flex", gap: 8 }}>
                                        <button className="btn btn-primary" disabled={busy}
                                                onClick={() => approve(r.requestId!)}>
                                            Approve
                                        </button>
                                        <button className="btn" disabled={busy}
                                                onClick={() => startReject(r.requestId!)}>
                                            Reject
                                        </button>
                                    </td>
                                </tr>

                                {rejectingId === r.requestId && (
                                    <tr>
                                        <td colSpan={6}>
                                            <div className="field">
                                                <label htmlFor="reason">
                                                    Reason for rejecting (the employee will see this)
                                                </label>
                                                <textarea id="reason" rows={3} maxLength={MAX_REASON}
                                                          value={reason}
                                                          onChange={(e) => setReason(e.target.value)} />
                                                <small>{reason.length} / {MAX_REASON}</small>
                                            </div>
                                            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                                                <button className="btn btn-primary" disabled={busy}
                                                        onClick={confirmReject}>
                                                    Reject request
                                                </button>
                                                <button className="btn" disabled={busy} onClick={cancelReject}>
                                                    Cancel
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
            <PendingTransfersCard />
            <div className="card" style={{ marginTop: 24, padding: 0, overflowX: "auto" }}>
                <h2 style={{ padding: "20px 24px 0" }}>Holiday obstacle requests</h2>
                {obstacles.length === 0 ? (
                    <p className="card-empty">No holiday obstacle requests waiting.</p>
                ) : (
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Type</th>
                            <th>Obstacle dates</th>
                            <th>Holiday dates</th>
                            <th>Submitted</th>
                            <th></th>
                        </tr>
                        </thead>
                        <tbody>
                        {obstacles.map(obstacle => (
                            <Fragment key={obstacle.holidayObstacleId}>
                                <tr>
                                    <td>{obstacle.userName}</td>
                                    <td>{obstacle.type === HolidayObstacleEnum.Illness ? "Illness" : "Other"}</td>
                                    <td>{obstacle.startDate} – {obstacle.endDate}</td>
                                    <td>{obstacle.holidayStartDate} – {obstacle.holidayEndDate}</td>
                                    <td>{obstacle.submitted ? new Date(obstacle.submitted).toLocaleString() : ""}</td>
                                    <td style={{ display: "flex", gap: 8 }}>
                                        <button
                                            className="btn btn-primary"
                                            disabled={busy}
                                            onClick={() => approveObstacle(obstacle.holidayObstacleId!)}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            className="btn"
                                            disabled={busy}
                                            onClick={() => startRejectObstacle(obstacle.holidayObstacleId!)}
                                        >
                                            Reject
                                        </button>
                                    </td>
                                </tr>
                                {rejectingObstacleId === obstacle.holidayObstacleId && (
                                    <tr>
                                        <td colSpan={6}>
                                            <div className="field">
                                                <label htmlFor="obstacle-reason">
                                                    Reason for rejecting (the employee will see this)
                                                </label>
                                                <textarea
                                                    id="obstacle-reason"
                                                    rows={3}
                                                    maxLength={MAX_REASON}
                                                    value={obstacleReason}
                                                    onChange={(e) => setObstacleReason(e.target.value)}
                                                />
                                                <small>{obstacleReason.length} / {MAX_REASON}</small>
                                            </div>
                                            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                                                <button className="btn btn-primary" disabled={busy} onClick={confirmRejectObstacle}>
                                                    Reject request
                                                </button>
                                                <button className="btn" disabled={busy} onClick={cancelRejectObstacle}>
                                                    Cancel
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </Fragment>
                        ))}
                        </tbody>
                    </table>
                )}
            </div>
            <div className="card" style={{ marginTop: 24 }}>
                <h2>Approved holidays</h2>

                {approvedRequests.length === 0 ? (
                    <p>No approved holidays.</p>
                ) : (
                    <table className="table">
                        <thead>
                        <tr>
                            <th>Employee</th>
                            <th>From</th>
                            <th>To</th>
                            <th>Account</th>
                            <th>Hours</th>
                            <th>Holiday obstacles</th>
                            <th></th>
                        </tr>
                        </thead>

                        <tbody>
                        {approvedRequests.map((r) => {
                            const holidayObstacles = allObstacles.filter(obstacle => obstacle.holidayRequestId === r.requestId);

                            return (
                                <tr key={r.requestId}>
                                    <td>{r.userName}</td>
                                    <td>{r.startDate}</td>
                                    <td>{r.endDate}</td>
                                    <td>
                                        {r.account === HolidayAccount.Week6
                                            ? "Week 6"
                                            : "Weeks 1-5"}
                                    </td>
                                    <td>{(r.hours ?? 0).toFixed(2)}</td>
                                    <td>
                                        {holidayObstacles.length === 0 ? (
                                            <span className="muted">None reported</span>
                                        ) : holidayObstacles.map(obstacle => {
                                            const badge = obstacle.status !== undefined ? OBSTACLE_STATUS_BADGE[obstacle.status] : undefined;

                                            return (
                                                <div key={obstacle.holidayObstacleId} style={{ marginBottom: 8 }}>
                                                    <strong>{obstacle.type === HolidayObstacleEnum.Illness ? "Illness" : "Other"}</strong>
                                                    <div>{obstacle.startDate} – {obstacle.endDate}</div>
                                                    {badge && <span className={badge.className}>{badge.label}</span>}
                                                    {obstacle.decisionNote && <div className="request-reason">Reason: {obstacle.decisionNote}</div>}
                                                </div>
                                            );
                                        })}
                                    </td>
                                    <td>
                                        {r.cancelRequested ? (
                                            <>
                                                <span className="badge badge-pending">Asks to cancel</span>{" "}
                                                <button className="btn btn-primary" disabled={busy} onClick={() => approveCancel(r)}>
                                                    Approve cancel
                                                </button>{" "}
                                                <button className="btn" disabled={busy} onClick={() => rejectCancel(r)}>
                                                    Keep holiday
                                                </button>
                                            </>
                                        ) : (
                                        <button
                                            className="btn"
                                            disabled={busy}
                                            onClick={() => cancelApproved(r)}
                                        >
                                            Cancel holiday
                                        </button>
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