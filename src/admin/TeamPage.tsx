import { useState } from 'react';
import { LoadState } from '../components/ui';
import { getProfiles, setUserRole } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDate } from '../lib/format';
import type { Profile, Role } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { ROLES } from './labels';
import { ConfirmModal, PageHead } from './parts';
import { useAction } from './useAction';

const ROLE_IDS = Object.keys(ROLES) as Role[];

export default function TeamPage() {
  const { profile: me } = useAuth();
  const { data: profiles, error, loading, reload } = useAsync(getProfiles);
  const { busy, run } = useAction();
  const [change, setChange] = useState<{ profile: Profile; role: Role } | null>(null);

  const apply = async (profile: Profile, role: Role) => {
    if (!await run(() => setUserRole(profile.id, role), `صار دور ${profile.username}: ${ROLES[role]}.`)) return;
    setChange(null);
    await reload();
  };

  return (
    <>
      <PageHead title="الفريق" description="حدّد من يقدر يدخل لوحة التحكم وماذا يقدر يعمل." />
      <div className="notice">
        <span>الحسابات الجديدة تُنشأ من Supabase (Authentication ثم Users)، وتظهر هنا بدور زبون حتى تغيّر دورها. الموظف يتابع الطلبات والحجوزات والرسائل، والمدير يعدّل كل شيء ما عدا الفريق.</span>
      </div>
      <LoadState loading={loading && !profiles} error={error} onRetry={reload} />
      {profiles && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الحساب</th><th>تاريخ الإضافة</th><th>الدور</th></tr></thead>
            <tbody>
              {profiles.map((profile) => {
                const isMe = profile.id === me?.id;
                return (
                  <tr key={profile.id}>
                    <td className="cell-main"><b>{profile.display_name || profile.username}</b>{isMe && <small className="muted"> (أنت)</small>}</td>
                    <td data-label="تاريخ الإضافة">{formatDate(profile.created_at)}</td>
                    <td data-label="الدور">
                      <select className="input role-select" aria-label={`دور ${profile.username}`} value={profile.role} disabled={busy || isMe}
                        title={isMe ? 'مالك آخر فقط يقدر يغيّر دورك' : undefined}
                        onChange={(event) => {
                          const role = ROLE_IDS.find((id) => id === event.target.value);
                          if (role) setChange({ profile, role });
                        }}>
                        {ROLE_IDS.map((role) => <option key={role} value={role}>{ROLES[role]}</option>)}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {change && (
        <ConfirmModal title="تغيير الدور" message={`تغيير دور ${change.profile.username} من ${ROLES[change.profile.role]} إلى ${ROLES[change.role]}؟`}
          confirmLabel="تغيير الدور" busy={busy} onConfirm={() => void apply(change.profile, change.role)} onClose={() => setChange(null)} />
      )}
    </>
  );
}
