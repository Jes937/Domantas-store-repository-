import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/client";

import type {
    RuleParameterDto,
    RuleVersionDto
} from "../api/Api";

type Rule = RuleParameterDto;
type Version = RuleVersionDto;
// The only place that touches the generated client; adjust here if yours doesn't wrap results in `.data`.
const rulesApi = {
    list: async (): Promise<Rule[]> => (await api.rules.rulesGet()).data,
    create: async (body: { ruleKey: string; value: number; effectiveFrom: string; note: string | null }) => {
        await api.rules.rulesCreate(body);
    },
    remove: async (id: string) => {
        await api.rules.rulesDelete(id);
    },
};

function errorText(err: unknown): string {
    const body = (err as { error?: unknown })?.error;
    return typeof body === "string" && body ? body : "Something went wrong.";
}

const tomorrow = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toLocaleDateString("sv-SE"); // yyyy-MM-dd, local time
};

export default function RulesPage() {
    const [rules, setRules] = useState<Rule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = async () => {
        try {
            setRules(await rulesApi.list());
            setError(null);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
    }, []);

    if (loading) return <p>Loading rules…</p>;

    return (
        <div>
            <h1>Rules</h1>
            <p>
                A new value applies from its effective-from date. Values already in effect are locked,
                so past calculations never change.
            </p>
            {error && <p role="alert">{error}</p>}
            {rules.map((rule) => (
                <RuleCard key={rule.key} rule={rule} onChanged={load} />
            ))}
        </div>
    );
}

function RuleCard({ rule, onChanged }: { rule: Rule; onChanged: () => Promise<void> }) {
    const [value, setValue] = useState("");
    const [effectiveFrom, setEffectiveFrom] = useState(tomorrow());
    const [note, setNote] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function submit(e: FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            await rulesApi.create({
                ruleKey: rule.key ?? "",
                value: Number(value),
                effectiveFrom,
                note: note.trim() || null,
            });
            setValue("");
            setNote("");
            await onChanged();
        } catch (err) {
            setError(errorText(err));
        } finally {
            setSaving(false);
        }
    }

    async function cancel(id: string) {
        try {
            await rulesApi.remove(id);
            await onChanged();
        } catch (err) {
            setError(errorText(err));
        }
    }

    return (
        <section>
            <h2>{rule.label}</h2>
            <p>
                Current value: <strong>{rule.currentValue} {rule.unit}</strong>
            </p>

            <form onSubmit={submit}>
                <label>
                    New value ({rule.unit})
                    <input
                        type="number" step="any" min="0" required
                        value={value} onChange={(e) => setValue(e.target.value)}
                    />
                </label>
                <label>
                    Effective from
                    <input
                        type="date" required min={tomorrow()}
                        value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)}
                    />
                </label>
                <label>
                    Note (e.g. which law change)
                    <input value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <button type="submit" disabled={saving || value === ""}>Schedule change</button>
            </form>
            {error && <p role="alert">{error}</p>}

            <table>
                <thead>
                <tr>
                    <th>Effective from</th><th>Value</th><th>Status</th><th>Set by</th><th>Note</th><th />
                </tr>
                </thead>
                <tbody>
                {(rule.versions ?? []).map((v)=> (
                    <tr key={v.id}>
                        <td>{v.effectiveFrom}</td>
                        <td>{v.value} {rule.unit}</td>
                        <td>{v.status}</td>
                        {/* createdBy is a user id; resolve it to a name if you want */}
                        <td>{v.createdBy}</td>
                        <td>{v.note}</td>
                        <td>
                            {v.status === "Scheduled" && (
                                <button type="button" onClick={() => cancel(v.id ??"")}>Cancel</button>
                            )}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </section>
    );
}