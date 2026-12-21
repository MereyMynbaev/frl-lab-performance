import { useState, type FormEvent } from 'react';
import type { ProfileUpdateRequest, User } from '@/shared/api/contracts';
import { Button, TextField } from '@/shared/ui';

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export interface ProfileFormProps {
  user: User;
  isSaving: boolean;
  onSave: (patch: ProfileUpdateRequest) => void;
}

export function ProfileForm({ user, isSaving, onSave }: ProfileFormProps) {
  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title);
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const dirty = name !== user.name || title !== user.title || avatarColor !== user.avatarColor;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({ name, title, avatarColor });
  };

  return (
    <form className="form" onSubmit={submit}>
      <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={name.trim() ? undefined : 'Name is required'} />
      <TextField label="Job title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <fieldset className="field">
        <legend>Avatar colour</legend>
        <div className="swatches">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="swatch"
              style={{ background: c }}
              aria-label={`Colour ${c}`}
              aria-pressed={avatarColor === c}
              onClick={() => setAvatarColor(c)}
            />
          ))}
        </div>
      </fieldset>
      <Button type="submit" loading={isSaving} disabled={!dirty || !name.trim()}>
        Save changes
      </Button>
    </form>
  );
}
