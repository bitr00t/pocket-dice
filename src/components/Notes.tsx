import { useRef, useState } from 'react';
import { text, useStored } from '../useStored';
import { Pencil } from './icons';

interface Props {
  gameId: string;
  gameName: string;
}

/** One notepad for each game. Everything typed is saved right away. */
export function Notes({ gameId, gameName }: Props) {
  const [note, setNote] = useStored(`notes-${gameId}`, '', text);
  const [cleared, setCleared] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const title = `${gameName} notes`;

  const open = () => {
    setCleared('');
    dialog.current?.showModal();
    // With notes to read, the keyboard would only be in the way.
    if (note === '') field.current?.focus();
  };
  const clear = () => {
    setCleared(note);
    setNote('');
  };
  const undo = () => {
    setNote(cleared);
    setCleared('');
  };

  return (
    <>
      <button
        type="button"
        className={note.trim() === '' ? 'open-notes' : 'open-notes used'}
        aria-label={note.trim() === '' ? title : `${title}, not empty`}
        onClick={open}
      >
        <Pencil />
      </button>
      <dialog
        ref={dialog}
        className="notes"
        aria-label={title}
        // The dialog's own box is covered by its content, so this is a tap beside it.
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className="sheet">
          <div className="notes-head">
            <h2>{title}</h2>
            <button type="button" className="primary" onClick={() => dialog.current?.close()}>
              Done
            </button>
          </div>
          <textarea
            ref={field}
            aria-label={title}
            placeholder="Initiative, ammo, clues, whose turn it is…"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setCleared('');
            }}
          />
          <div className="notes-foot">
            <span>Saved on this device</span>
            {cleared === '' ? (
              <button type="button" disabled={note === ''} onClick={clear}>
                Clear
              </button>
            ) : (
              <button type="button" onClick={undo}>
                Undo
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
