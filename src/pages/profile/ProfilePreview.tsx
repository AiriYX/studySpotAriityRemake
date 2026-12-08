import { Buddy } from '../../components/buddies/Buddy';

type Props = { avatar: number; name: string; bio: string };

/** The coloured half of a profile card. */
export const ProfilePreview = ({ avatar, name, bio }: Props) => (
  <div className="profile-preview">
    <Buddy number={avatar} happy />
    <h2>{name}</h2>
    <p className="profile-bio">{bio}</p>
  </div>
);
