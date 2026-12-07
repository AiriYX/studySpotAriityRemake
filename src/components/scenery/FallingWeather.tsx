export const FallingWeather = ({ type }: { type: 'rain' | 'snow' }) => (
  <div className="shower" aria-hidden="true">
    <div className={`drops ${type}`} />
  </div>
);
