import { Brand } from './Brand';

/** The strip at the bottom of a page. */
export function Footer() {
  return (
    <footer>
      <Brand />
      <span className="sprouted">Sprouted at City College 🌱</span>
    </footer>
  );
}
