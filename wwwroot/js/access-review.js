// Native modal focus containment, Escape cancellation and background inertness.
export function open(dialog, cancelButton, reference) {
    if (dialog.open) return;
    const cancel = event => {
        event.preventDefault();
        reference.invokeMethodAsync('CancelBulkReview');
    };
    dialog.addEventListener('cancel', cancel);
    dialog.addEventListener('close', () => dialog.removeEventListener('cancel', cancel), { once: true });
    dialog.showModal();
    cancelButton.focus();
}
export function close(dialog) { if (dialog.open) dialog.close(); }
