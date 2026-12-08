import { Brand } from '../../components/Brand';
import { BuddyTable } from '../../components/buddies/BuddyTable';
import { Cloud } from '../../components/scenery/Cloud';
import { SignInForm } from './SignInForm';

const LINES = ['Hi there!', 'We saved you a seat', 'Coffee’s still hot'];

export const SignInPage = () => (
  <div className="signin">
    <div className="scene">
      <Brand />
      <Cloud position={1} />
      <Cloud position={2} />
      <BuddyTable buddies={[2, 0, 1]} lines={LINES} />
    </div>
    <SignInForm />
  </div>
);
