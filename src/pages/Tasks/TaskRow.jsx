import { useEffect, useRef, useState } from "react";
import { CheckIcon, PencilIcon, TrashIcon, XIcon } from "../../components/Icons";
import { formatTime, wasEdited } from "./dates";

export default function TaskRow({ task, editing, draft, onDraftChange, busy, onEdit, onCancel, onSave, onDelete }) {
  const editBtn = useRef(null);
  const deleteBtn = useRef(null);
  const keepBtn = useRef(null);
  const wasEditing = useRef(false);
  const wasConfirming = useRef(false);
  const [confirming, setConfirming] = useState(false);

  // Return focus to the pencil after save/cancel so keyboard users keep their place.
  useEffect(() => {
    if (wasEditing.current && !editing) editBtn.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  // Delete confirm: focus lands on the safe choice ("keep"); cancelling returns focus to the trash icon.
  useEffect(() => {
    if (confirming) keepBtn.current?.focus();
    else if (wasConfirming.current) deleteBtn.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  function onEditKeyDown(e) {
    if (e.key === "Escape") { e.preventDefault(); onCancel(); }
    else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (draft.trim() && !busy) onSave(task);
    }
  }

  function onActionsKeyDown(e) {
    if (confirming && e.key === "Escape") { e.preventDefault(); setConfirming(false); }
  }

  async function confirmDelete() {
    const ok = await onDelete(task);
    if (!ok) setConfirming(false); // on success the row is removed, so there is nothing to reset
  }

  return (
    <li className="task-row">
      <span className="task-dot" aria-hidden="true" />

      <div className="task-body">
        {editing ? (
          <>
            <textarea
              autoFocus
              aria-label="Edit task description"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={onEditKeyDown}
              onFocus={(e) => e.currentTarget.setSelectionRange(draft.length, draft.length)}
              maxLength={1000}
              rows={2}
            />
            <span className="task-hint">Enter to save, Shift+Enter for a new line, Esc to cancel</span>
          </>
        ) : (
          <>
            <span className="task-text">{task.description}</span>
            {confirming && <span className="task-hint warn">Delete this task? Esc to keep it.</span>}
          </>
        )}
      </div>

      <span className="task-time" title={wasEdited(task) ? "Edited" : undefined}>
        {formatTime(task.createdAt)}{wasEdited(task) && !editing ? " (edited)" : ""}
      </span>

      <span className="task-actions" onKeyDown={onActionsKeyDown}>
        {editing ? (
          <>
            <button type="button" className="icon-btn primary" aria-label="Save changes" title="Save (Enter)"
                    disabled={busy || !draft.trim()} onClick={() => onSave(task)}>
              <CheckIcon />
            </button>
            <button type="button" className="icon-btn" aria-label="Cancel editing" title="Cancel (Esc)" onClick={onCancel}>
              <XIcon />
            </button>
          </>
        ) : confirming ? (
          <>
            <button type="button" className="icon-btn danger" aria-label="Confirm delete" title="Delete task"
                    disabled={busy} onClick={confirmDelete}>
              <TrashIcon />
            </button>
            <button ref={keepBtn} type="button" className="icon-btn" aria-label="Keep task" title="Keep (Esc)"
                    onClick={() => setConfirming(false)}>
              <XIcon />
            </button>
          </>
        ) : (
          <>
            <button ref={editBtn} type="button" className="icon-btn" aria-label={`Edit task: ${task.description}`}
                    title="Edit" onClick={() => onEdit(task)}>
              <PencilIcon />
            </button>
            <button ref={deleteBtn} type="button" className="icon-btn trash" aria-label={`Delete task: ${task.description}`}
                    title="Delete" onClick={() => setConfirming(true)}>
              <TrashIcon />
            </button>
          </>
        )}
      </span>
    </li>
  );
}
