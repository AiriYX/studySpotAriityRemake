import { CalendarArrowUp } from 'lucide-react';
import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { readSchedule } from '../../lib/schedule/readSchedule';
import type { FoundEvent } from '../../lib/schedule/types';
import { usePlanner } from '../../state/PlannerContext';
import { Dialog } from '../Dialog';
import { FIRST_SETTINGS, ReviewSchedule } from './ReviewSchedule';

const ACCEPTED_FILES = '.ics,.ical,.pdf,text/calendar,application/pdf';

const LOOKS = {
  button: { className: 'btn plain', iconSize: 18 },
  dropzone: { className: 'dropzone', iconSize: 30 },
};

type Props = { look: keyof typeof LOOKS; children: ReactNode };

/** Click or drop a file here. What we find is reviewed before anything is saved. */
export function ImportSchedule({ look, children }: Props) {
  const { importSchedule } = usePlanner();
  const { className, iconSize } = LOOKS[look];
  const fileInput = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<FoundEvent[] | null>(null);
  const [settings, setSettings] = useState(FIRST_SETTINGS);
  const [error, setError] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [isDraggedOver, setIsDraggedOver] = useState(false);

  const openFilePicker = () => fileInput.current?.click();

  async function readFile(file?: File) {
    if (!file || isReading) return;
    setIsReading(true);
    setError('');
    try {
      setFound(await readSchedule(file));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'That file couldn’t be read.');
    }
    setIsReading(false);
  }

  function onDragOver(event: DragEvent) {
    event.preventDefault();
    setIsDraggedOver(true);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setIsDraggedOver(false);
    void readFile(event.dataTransfer.files[0]);
  }

  return (
    <>
      <button
        type="button"
        className={`${className} ${isDraggedOver ? 'over' : ''}`}
        aria-busy={isReading}
        onClick={openFilePicker}
        onDragOver={onDragOver}
        onDragLeave={() => setIsDraggedOver(false)}
        onDrop={onDrop}
      >
        <CalendarArrowUp size={iconSize} />
        {isReading ? 'Reading your file' : children}
      </button>
      <input
        ref={fileInput}
        id={`schedule-file-${look}`}
        type="file"
        accept={ACCEPTED_FILES}
        hidden
        onChange={event => {
          void readFile(event.target.files?.[0]);
          event.target.value = ''; // lets the same file be picked again
        }}
      />

      {error && (
        <Dialog title="That didn’t work" onClose={() => setError('')}>
          <p>{error}</p>
          <div className="row">
            <button
              className="btn"
              onClick={() => {
                setError('');
                openFilePicker();
              }}
            >
              Try another file
            </button>
          </div>
        </Dialog>
      )}

      {found && (
        <ReviewSchedule
          found={found}
          onChange={setFound}
          settings={settings}
          onSettingsChange={setSettings}
          onSave={importSchedule}
          onClose={() => setFound(null)}
        />
      )}
    </>
  );
}
