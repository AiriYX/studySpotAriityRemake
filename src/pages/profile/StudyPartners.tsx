import { Buddy } from '../../components/buddies/Buddy';
import { usePlanner } from '../../state/PlannerContext';

export function StudyPartners() {
  const { isShared } = usePlanner();
  return (
    <section className="profile-section" aria-labelledby="study-partners-title">
      <h2 id="study-partners-title">Your most frequent study buddies</h2>
      <p>
        Based on past confirmed sessions together
        {isShared ? ' across all your groups' : ' in this browser'}. Sessions count after they end,
        using New York time; attendance isn’t tracked.
      </p>
      <PartnerList />
    </section>
  );
}

function PartnerList() {
  const { studyPartners, buddyNumber } = usePlanner();
  const { loading, error, retry, partners } = studyPartners;

  if (loading) return <p role="status">Loading your study buddies…</p>;
  if (error) {
    return (
      <div>
        <p role="alert">{error}</p>
        <button type="button" className="btn" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }
  if (!partners.length) {
    return (
      <p className="fine">
        No past sessions together yet. Confirm a study plan with a buddy to get started.
      </p>
    );
  }
  return (
    <ol className="study-partners">
      {partners.map(person => (
        <li key={person.id}>
          <Buddy number={buddyNumber(person)} happy />
          <span>{person.name}</span>
          <strong>
            {person.sessions} {person.sessions === 1 ? 'session' : 'sessions'}
          </strong>
        </li>
      ))}
    </ol>
  );
}
