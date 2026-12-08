import { useEffect, useState } from "react";
import { api } from "../../api/client.ts";
import type { PendingTransfer } from "../../api/Api.ts";
import { useDialog } from "../useDialog.tsx";

// Reads the error message the API sends back
async function errorText(err: unknown, fallback: string) {
    return err instanceof Response ? await err.text() : fallback;
}

// "2026-12-03T10:15:00Z" -> "3 Dec 2026"
function niceDate(iso?: string) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Approvals page: transfers waiting for the accountant's decision
export function PendingTransfersCard() {
    const [transfers, setTransfers] = useState<PendingTransfer[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { confirm, prompt, dialog } = useDialog();

    useEffect(() => {
        void load();
    }, []);

    async function load() {
        try {
            const res = await api.transfer.transferGetPending();
            setTransfers(res.data);
            // Tell the sidebar badge to update
            window.dispatchEvent(new Event("approvals-changed"));
        } catch {
            setError("Could not load transfer requests.");
        }
    }

    async function approve(t: PendingTransfer) {
        const ok = await confirm({
            title: "Approve transfer?",
            message: <>Move <strong>{(t.hours ?? 0).toFixed(2)} hours</strong> for {t.userName} to the next holiday period.</>,
            confirmLabel: "Approve",
        });
        if (!ok) return;

        setBusy(true);
        setError(null);

        try {
            await api.transfer.transferApprove(t.requestId!);
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not approve the transfer."));
        } finally {
            setBusy(false);
        }
    }

    async function reject(t: PendingTransfer) {
        const reason = await prompt({
            title: "Reject transfer?",
            message: <>{t.userName} asked to move {(t.hours ?? 0).toFixed(2)} hours.</>,
            inputLabel: "Reason (the employee will see it)",
            confirmLabel: "Reject",
            danger: true,
        });
        if (reason === null) return;

        setBusy(true);
        setError(null);

        try {
            await api.transfer.transferReject(t.requestId!, { reason });
            await load();
        } catch (err) {
            setError(await errorText(err, "Could not reject the transfer."));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="card" style={{ marginTop: 24 }}>
            {dialog}
            <h2>Transfer requests</h2>
            <p className="muted">Employees asking to move up to one week of holiday to the next period.</p>

            {error && <p className="alert" role="alert">{error}</p>}

            {transfers.length === 0 ? (
                <p>No transfer requests waiting.</p>
            ) : (
                <table className="table">
                    <thead>
                    <tr><th>Employee</th><th>Hours</th><th>Sent</th><th></th></tr>
                    </thead>
                    <tbody>
                    {transfers.map(t => (
                        <tr key={t.requestId}>
                            <td>{t.userName}</td>
                            <td className="mono">{(t.hours ?? 0).toFixed(2)}</td>
                            <td>{niceDate(t.submitted)}</td>
                            <td style={{ display: "flex", gap: 8 }}>
                                <button className="btn btn-primary" disabled={busy} onClick={() => approve(t)}>
                                    Approve
                                </button>
                                <button className="btn" disabled={busy} onClick={() => reject(t)}>
                                    Reject
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}