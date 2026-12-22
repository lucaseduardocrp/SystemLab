import { useState } from 'react';
import { Github, LogOut, Trash2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { messages } from '../../auth/messages';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';

/** Who is signed in, with sign-out and deleting the account (which erases everything it owns). */
export function AccountSection() {
  const m = useMessages(messages);
  const { user, signOut, deleteAccount } = useAuth();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(m.deleteConfirm)) return;
    setBusy(true);
    await deleteAccount().finally(() => setBusy(false));
  }

  return (
    <>
      <h2 className="section-title"><Github size={17} />{m.account}</h2>
      <div className="panel setting-card" data-testid="account">
        <div className="setting-row">
          <div className="setting-text account-user">
            {user.avatarUrl && <img src={user.avatarUrl} alt="" className="account-avatar" />}
            <strong>{user.name ?? user.login}</strong>
            <small>{m.signedInAs(user.login)}</small>
          </div>
          <div className="chip-row">
            <Button size="sm" disabled={busy} onClick={() => void signOut()}><LogOut size={14} />{m.signOut}</Button>
            <Button size="sm" variant="danger" disabled={busy} onClick={() => void remove()}><Trash2 size={14} />{m.deleteAccount}</Button>
          </div>
        </div>
      </div>
    </>
  );
}
