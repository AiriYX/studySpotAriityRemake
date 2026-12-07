import { useEffect, useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { drawInvite, type Invite } from './drawInvite';

const FILE_NAME = 'study-invite.png';

type Picture = { file: File; url: string };

/** Draws the invite, then offers to save or share it. */
export function InvitePicture({ invite, onClose }: { invite: Invite; onClose: () => void }) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = '';
    let isClosed = false;
    drawInvite(invite)
      .then(image => {
        if (isClosed) return;
        url = URL.createObjectURL(image);
        setPicture({ file: new File([image], FILE_NAME, { type: 'image/png' }), url });
      })
      .catch(() => setFailed(true));
    return () => {
      isClosed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  return (
    <Dialog title="Your invite" onClose={onClose}>
      {failed ? (
        <p>The picture couldn’t be made in this browser. Use “Copy for group chat” instead.</p>
      ) : (
        <div className="poster">
          {picture ? (
            <img
              src={picture.url}
              alt={`Invite: ${invite.place}, ${invite.date}, ${invite.time}`}
            />
          ) : (
            <p>Painting your invite</p>
          )}
        </div>
      )}
      {picture && (
        <div className="row">
          <a className="btn" href={picture.url} download={FILE_NAME}>
            Save picture
          </a>
          <ShareButton file={picture.file} />
        </div>
      )}
    </Dialog>
  );
}

/** Only shows on devices that can share files, which is mostly phones. */
function ShareButton({ file }: { file: File }) {
  if (!navigator.canShare?.({ files: [file] })) return null;
  const share = () => navigator.share({ files: [file] }).catch(() => {}); // they closed the share menu
  return (
    <button className="btn pale" onClick={share}>
      Share
    </button>
  );
}
