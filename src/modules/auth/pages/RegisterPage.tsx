import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, Input, RadioGroup, Select } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import { RegisterFormValues, registerFormSchema } from '../../../shared/validations/authSchemas';
import { AuthCardLayout } from '../components/AuthCardLayout';
import { ResendVerificationBox } from '../components/ResendVerificationBox';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const loginLink =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? `/login?redirect=${encodeURIComponent(redirectParam)}`
      : '/login';
  const showToast = useToastStore((s) => s.showToast);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      role: 'APPLICANT',
      applicantType: 'STUDENT',
    },
  });

  const selectedRole = watch('role');
  const applicantType = watch('applicantType');

  const mutation = useMutation({
    mutationFn: ({ confirmPassword: _cp, ...payload }: RegisterFormValues) =>
      authService.register(payload),
    onSuccess: (data) => {
      setRegisteredEmail(data.user.email);
      showToast('Account created! Please verify your email.', 'success');
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Registration failed'), 'error');
    },
  });

  if (registeredEmail) {
    return (
      <AuthCardLayout title="Check your inbox">
        <div className="text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-[#15803D] mx-auto" />
          <p className="text-sm text-brand-muted">
            We sent a verification link to{' '}
            <span className="font-semibold text-brand-text">{registeredEmail}</span>. Verify your
            email to activate your account.
          </p>
          <ResendVerificationBox
            initialEmail={registeredEmail}
            title="Didn't receive the email?"
            description="Check your spam folder or click below to resend the verification link."
          />
          <Link to={loginLink} className="block pt-1">
            <Button fullWidth>Go to Login</Button>
          </Link>
        </div>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout
      maxWidth="lg"
      title="Create your account"
      subtitle="Join Find My Trainer as a Learner / Corporate Client or Trainer"
    >
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <RadioGroup
          label="I want to register as"
          name="role"
          direction="horizontal"
          value={selectedRole}
          onChange={(val) => setValue('role', val as 'APPLICANT' | 'TRAINER')}
          options={[
            { label: 'Applicant (Student / Corporate)', value: 'APPLICANT' },
            { label: 'Trainer', value: 'TRAINER' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            required
            placeholder="e.g. Priya Sharma"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="Phone Number"
            placeholder="+91 98765 43210"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <Input
          label="Email Address"
          type="email"
          required
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            type="password"
            required
            placeholder="Min 8 chars, upper, lower & number"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm Password"
            type="password"
            required
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        <Input
          label="City / Location"
          placeholder="e.g. Bengaluru"
          error={errors.city?.message}
          {...register('city')}
        />

        {selectedRole === 'TRAINER' ? (
          <Input
            label="Primary Expertise"
            placeholder="e.g. Java Full Stack, AWS, React"
            helperText="Admin will review your trainer registration before granting full portal access."
            error={errors.primaryExpertise?.message}
            {...register('primaryExpertise')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Applicant Type"
              value={applicantType || 'STUDENT'}
              onChange={(e) => setValue('applicantType', e.target.value as 'STUDENT' | 'CORPORATE')}
              options={[
                { label: 'Individual Student', value: 'STUDENT' },
                { label: 'Corporate Client', value: 'CORPORATE' },
              ]}
            />
            {applicantType === 'CORPORATE' && (
              <Input
                label="Organization Name"
                placeholder="Company Pvt Ltd"
                error={errors.organizationName?.message}
                {...register('organizationName')}
              />
            )}
          </div>
        )}

        <Button type="submit" fullWidth loading={mutation.isPending}>
          Create Account
        </Button>
      </form>

      <div className="pt-4 border-t border-brand-border text-center text-sm text-brand-muted">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-primary hover:underline">
          Sign in
        </Link>
      </div>
    </AuthCardLayout>
  );
};
