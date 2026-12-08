import { DueBanner } from './components/DueBanner';
import { FloatingClementine } from './components/FloatingClementine';
import { PlannerLayout } from './components/PlannerLayout';
import { Toast } from './components/Toast';
import { DecidePage } from './pages/decide/DecidePage';
import { FocusPage } from './pages/focus/FocusPage';
import { LandingPage } from './pages/landing/LandingPage';
import { SignInPage } from './pages/sign-in/SignInPage';
import { WhenPage } from './pages/when/WhenPage';
import { WherePage } from './pages/where/WherePage';
import { usePlanner } from './state/PlannerContext';
import { useLiveSky } from './state/useLiveSky';
import { useRoute, type Route } from './state/useRoute';

export function App() {
  // Read once here: each useRoute also scrolls to the top when the page changes.
  const route = useRoute();

  return (
    <>
      <DueBanner />
      <CurrentPage route={route} />
      <FloatingClementine route={route} />
      <Toast />
    </>
  );
}

const PAGES_THAT_NEED_A_NAME: Route[] = ['when', 'where', 'decide'];

function CurrentPage({ route }: { route: Route }) {
  const { user, backendLoading, backendError, retryBackend, signOut } = usePlanner();
  const sky = useLiveSky();

  if (backendLoading)
    return (
      <main className="backend-state" aria-busy={!backendError}>
        <h1>{backendError ? 'Could not load your group' : 'Loading your study group…'}</h1>
        {backendError && (
          <>
            <p role="alert">{backendError}</p>
            <button className="btn" onClick={retryBackend}>
              Try again
            </button>
          </>
        )}
        {user && (
          <button className="text" onClick={signOut}>
            Sign out
          </button>
        )}
      </main>
    );

  if (!user && PAGES_THAT_NEED_A_NAME.includes(route)) return <SignInPage />;

  switch (route) {
    case 'when':
      return (
        <PlannerLayout step="when">
          <WhenPage />
        </PlannerLayout>
      );
    case 'where':
      return (
        <PlannerLayout step="where">
          <WherePage />
        </PlannerLayout>
      );
    case 'decide':
      return <DecidePage />;
    case 'focus':
      return <FocusPage skyHour={sky.liveHour} />;
    case 'signin':
      return <SignInPage />;
    default:
      return <LandingPage sky={sky} />;
  }
}
