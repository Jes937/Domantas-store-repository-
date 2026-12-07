import { useEffect, useRef, useState, type ReactNode } from "react";

type DialogOptions = {
    title: string;
    message?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    // label above the text field
    inputLabel?: string;
};

type OpenDialog = DialogOptions & {
    withInput: boolean;
    resolve: (value: string | boolean | null) => void;
};

// confirm popup
export function useDialog() {
    const [open, setOpen] = useState<OpenDialog | null>(null);
    const [text, setText] = useState("");
    const [inputError, setInputError] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const confirmRef = useRef<HTMLButtonElement>(null);

    function confirm(options: DialogOptions) {
        return new Promise<boolean>(resolve => {
            setText("");
            setInputError(false);
            setOpen({ ...options, withInput: false, resolve: v => resolve(v === true) });
        });
    }

    function prompt(options: DialogOptions) {
        return new Promise<string | null>(resolve => {
            setText("");
            setInputError(false);
            setOpen({ ...options, withInput: true, resolve: v => resolve(typeof v === "string" ? v : null) });
        });
    }

    function close(value: string | boolean | null) {
        open?.resolve(value);
        setOpen(null);
    }

    function handleConfirm() {
        if (!open) return;
        if (open.withInput) {
            if (text.trim() === "") {
                setInputError(true);
                inputRef.current?.focus();
                return;
            }
            close(text.trim());
        } else {
            close(true);
        }
    }

    // confirm button and close on Escape
    useEffect(() => {
        if (!open) return;
        (open.withInput ? inputRef.current : confirmRef.current)?.focus();

        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") close(open!.withInput ? null : false);
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const dialog = open && (
        <div className="dialog-backdrop" onClick={() => close(open.withInput ? null : false)}>
            <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"
                 onClick={e => e.stopPropagation()}>
                <h2 id="dialog-title">{open.title}</h2>
                {open.message && <div className="dialog-message">{open.message}</div>}

                {open.withInput && (
                    <div className="field">
                        <label htmlFor="dialog-input">{open.inputLabel ?? "Reason"}</label>
                        <textarea id="dialog-input" ref={inputRef} rows={3} maxLength={500}
                                  value={text}
                                  onChange={e => { setText(e.target.value); setInputError(false); }} />
                        {inputError && <small className="dialog-error">Please write a reason.</small>}
                    </div>
                )}

                <div className="dialog-actions">
                    <button type="button" className="btn" onClick={() => close(open.withInput ? null : false)}>
                        {open.cancelLabel ?? "Cancel"}
                    </button>
                    <button type="button" ref={confirmRef}
                            className={open.danger ? "btn btn-danger" : "btn btn-primary"}
                            onClick={handleConfirm}>
                        {open.confirmLabel ?? "OK"}
                    </button>
                </div>
            </div>
        </div>
    );

    return { confirm, prompt, dialog };
}