import { Pause, Play, RotateCcw } from 'lucide-react';
import type { useFocusTimer } from './useFocusTimer';

/** The buttons under the timer change with what it's doing. */
export function TimerButtons({ timer }: { timer: ReturnType<typeof useFocusTimer> }) {
  if (timer.isDone && timer.isBreak) {
    return (
      <button className="btn" onClick={() => timer.setUpFocus()}>
        Peel another one
      </button>
    );
  }

  if (timer.isDone) {
    return (
      <>
        <button className="btn" onClick={timer.startBreak}>
          Take a 5 minute break
        </button>
        <button className="btn pale" onClick={() => timer.setUpFocus()}>
          Skip the break
        </button>
      </>
    );
  }

  return (
    <>
      {timer.isRunning ? (
        <button className="btn" onClick={timer.pause}>
          <Pause size={19} /> Pause
        </button>
      ) : (
        <button className="btn" onClick={timer.start}>
          <Play size={19} /> {timer.isStarted ? 'Keep going' : 'Start'}
        </button>
      )}
      {timer.isStarted && (
        <button className="btn pale" onClick={timer.startOver}>
          <RotateCcw size={18} /> Start over
        </button>
      )}
    </>
  );
}
