import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from './LoginForm';

describe('<LoginForm /> (presentational)', () => {
  it('validates input before calling onSubmit', async () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} isSubmitting={false} />);

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Email'), 'researcher@frl.lab');
    await userEvent.type(screen.getByLabelText('Password'), 'research123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'researcher@frl.lab', password: 'research123' });
  });

  it('renders the server error and a busy button', () => {
    render(<LoginForm onSubmit={vi.fn()} isSubmitting error="Invalid email or password" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: /sign in/i })).toBeDisabled();
  });
});
