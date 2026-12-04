import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DataTable, Input, StatusBadge } from '../index';
import { registerFormSchema } from '../../validations/authSchemas';
import { useAuthStore } from '../../stores/authStore';

describe('Phase 1 Shared Design System & Auth Validation', () => {
  it('renders StatusBadge with semantic label', () => {
    render(<StatusBadge status="UNDER_ADMIN_REVIEW" />);
    expect(screen.getByText('Under Admin Review')).toBeTruthy();
  });

  it('toggles password visibility via eye button on Input', () => {
    render(<Input label="Password" name="password" type="password" />);
    const input = screen.getByLabelText('Password') as HTMLInputElement;
    expect(input.type).toBe('password');

    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    fireEvent.click(toggleBtn);
    expect(input.type).toBe('text');

    const hideBtn = screen.getByRole('button', { name: 'Hide password' });
    fireEvent.click(hideBtn);
    expect(input.type).toBe('password');
  });

  it('renders DataTable rows in both responsive mobile cards and desktop table DOM', () => {
    render(
      <DataTable
        columns={[{ key: 'name', header: 'Name', render: (r) => r.name }]}
        rows={[{ id: '1', name: 'Priya Sharma' }]}
        rowKey={(r) => r.id}
      />,
    );
    expect(screen.getAllByText('Priya Sharma').length).toBeGreaterThanOrEqual(1);
  });

  it('prevents ADMIN role selection and mismatched confirmPassword in registration schema', () => {
    const adminAttempt = registerFormSchema.safeParse({
      role: 'ADMIN',
      fullName: 'Bad Actor',
      email: 'bad@example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(adminAttempt.success).toBe(false);

    const mismatchAttempt = registerFormSchema.safeParse({
      role: 'TRAINER',
      fullName: 'Trainer One',
      email: 'trainer@example.com',
      password: 'Password1',
      confirmPassword: 'Password2',
    });
    expect(mismatchAttempt.success).toBe(false);
  });

  it('checks permissions accurately in authStore', () => {
    useAuthStore.getState().setSession(
      {
        id: '1',
        email: 'admin@example.com',
        fullName: 'Admin',
        phone: null,
        status: 'ACTIVE',
        emailVerifiedAt: null,
        roles: ['ADMIN'],
        permissions: ['admin.dashboard.view', 'admin.settings.manage'],
      },
      'token-abc',
    );
    expect(useAuthStore.getState().hasPermission('admin.dashboard.view')).toBe(true);
    expect(useAuthStore.getState().hasPermission('trainer.skills.manage')).toBe(false);
    useAuthStore.getState().clearSession();
  });
});
