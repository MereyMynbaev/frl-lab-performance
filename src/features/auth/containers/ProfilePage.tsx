import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import { useDocumentTitle } from '@/shared/hooks';
import { formatDate } from '@/shared/lib/format';
import { Avatar, Card, PageHeader } from '@/shared/ui';
import { profileFeedbackCleared, updateProfile } from '../model/authSlice';
import { selectAuth } from '../model/selectors';
import { ProfileForm } from '../ui/ProfileForm';

export default function ProfilePage() {
  useDocumentTitle('Profile');
  const dispatch = useAppDispatch();
  const { user, profileStatus, profileError } = useSelector(selectAuth);

  useEffect(() => () => void dispatch(profileFeedbackCleared()), [dispatch]);

  if (!user) return null;

  return (
    <>
      <PageHeader title="Profile" subtitle="Manage your personal information" />
      <div className="grid grid--2">
        <Card title="Account">
          <div className="profile-summary">
            <Avatar name={user.name} color={user.avatarColor} size={64} />
            <div>
              <strong>{user.name}</strong>
              <div className="muted">{user.title}</div>
              <div className="muted">{user.email}</div>
              <div className="muted">
                Role: {user.role} · member since {formatDate(user.createdAt)}
              </div>
            </div>
          </div>
        </Card>
        <Card title="Edit profile">
          {/* key resets the form when the saved user changes */}
          <ProfileForm key={`${user.name}|${user.title}|${user.avatarColor}`} user={user} isSaving={profileStatus === 'loading'} onSave={(p) => dispatch(updateProfile(p))} />
          {profileStatus === 'succeeded' && <div className="alert alert--success">Profile saved.</div>}
          {profileError && (
            <div className="alert alert--error" role="alert">
              {profileError.message}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
