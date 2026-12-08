import { useEffect } from 'react';
import { DueBanner } from './components/DueBanner';
import { FloatingClementine } from './components/FloatingClementine';
import { PlannerLayout } from './components/PlannerLayout';
import { Toast } from './components/Toast';
import { DecidePage } from './pages/decide/DecidePage';
import { FocusPage } from './pages/focus/FocusPage';
import { HomePage } from './pages/home/HomePage';
import { LandingPage } from './pages/landing/LandingPage';
import { SignInPage } from './pages/sign-in/SignInPage';
import { WhenPage } from './pages/when/WhenPage';
import { WherePage } from './pages/where/WherePage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { usePlanner } from './state/PlannerContext';
import { useLiveSky } from './state/useLiveSky';
import { useRoute, type Route } from './state/useRoute';

export function App() {
  // Read once here: each useRoute also scrolls to the top when the page changes.
  const route = useRoute();
  const { user, isShared, backendLoading, groupInvite, invitation } = usePlanner();
  const destination: Route = groupInvite || invitation ? 'when' : 'home';
  const redirect = !!user && (route.page === '' || (isShared && route.page === 'signin'));
  const currentRoute = redirect ? { page: destination } : route;

  useEffect(() => {
    if (redirect && !backendLoading) location.replace(`#/${destination}`);
  }, [redirect, backendLoading, destination]);

  return (
    <>
      <DueBanner />
      <CurrentPage route={currentRoute} />
      <FloatingClementine route={currentRoute.page} />
      <Toast />
    </>
  );
}

const PAGES_THAT_NEED_A_NAME: Route[] = ['home', 'when', 'where', 'decide', 'profile'];

function CurrentPage({ route: match }: { route: ReturnType<typeof useRoute> }) {
  const { page: route, userId: profileUserId } = match;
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
    case 'home':
      return <HomePage sky={sky} />;
    case 'profile':
      return (
        <ProfilePage key={`${user!.id}:${profileUserId ?? user!.id}`} userId={profileUserId} />
      );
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
