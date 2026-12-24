import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { toApiError } from '@/api';
import { AuthField } from '@/components/auth/auth-field';
import { AuthShell } from '@/components/auth/auth-shell';
import { FormError } from '@/components/auth/form-error';
import { validateSignup, type SignupErrors } from '@/components/auth/validation';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/hooks/use-auth';
import { getReturnToHref, getReturnToParam } from '@/lib/auth-return';

export function SignUpScreen() {
  const { isAuthenticated, register } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ returnTo?: string | string[] }>();
  const returnTo = getReturnToParam(params.returnTo);
  const returnToHref = getReturnToHref(params.returnTo);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Redirect href={returnToHref} />;
  }

  const navigateToSignIn = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: '/sign-in',
      params: returnTo ? { returnTo } : {},
    });
  };

  const clearFieldError = (field: keyof SignupErrors) => {
    setFormError(null);
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const nextErrors = validateSignup({ name, email, password, confirmPassword });
    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    const normalizedEmail = email.trim().toLowerCase();

    setIsSubmitting(true);
    try {
      const result = await register({ name: name.trim(), email: normalizedEmail, password });
      if (!result.signedIn) {
        router.replace({
          pathname: '/sign-in',
          params: {
            email: normalizedEmail,
            registered: '1',
            ...(returnTo ? { returnTo } : {}),
          },
        });
      }
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Sign up to reserve seats and track your tickets."
      onBack={navigateToSignIn}>
      <FormError message={formError} />

      <View className="gap-4">
        <AuthField
          label="Name"
          autoCapitalize="words"
          autoComplete="name"
          editable={!isSubmitting}
          error={errors.name}
          placeholder="Your name"
          returnKeyType="next"
          textContentType="name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            clearFieldError('name');
          }}
        />
        <AuthField
          label="Email"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          editable={!isSubmitting}
          error={errors.email}
          keyboardType="email-address"
          placeholder="you@example.com"
          returnKeyType="next"
          textContentType="emailAddress"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            clearFieldError('email');
          }}
        />
        <AuthField
          label="Password"
          autoCapitalize="none"
          autoComplete="new-password"
          autoCorrect={false}
          editable={!isSubmitting}
          error={errors.password}
          placeholder="8-16 characters"
          returnKeyType="next"
          secureTextEntry
          textContentType="newPassword"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearFieldError('password');
          }}
        />
        <AuthField
          label="Confirm password"
          autoCapitalize="none"
          autoComplete="new-password"
          autoCorrect={false}
          editable={!isSubmitting}
          error={errors.confirmPassword}
          placeholder="Re-enter your password"
          returnKeyType="done"
          secureTextEntry
          textContentType="newPassword"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            clearFieldError('confirmPassword');
          }}
          onSubmitEditing={() => void handleSubmit()}
        />
      </View>

      <Button size="lg" disabled={isSubmitting} onPress={() => void handleSubmit()}>
        <Text>{isSubmitting ? 'Creating account...' : 'Create account'}</Text>
        {!isSubmitting ? <Icon as={ArrowRight} /> : null}
      </Button>

      <View className="flex-row flex-wrap items-center justify-center gap-1">
        <Text variant="muted">Already have an account?</Text>
        <Button
          variant="link"
          size="sm"
          className="px-1"
          disabled={isSubmitting}
          onPress={navigateToSignIn}>
          <Text>Sign in</Text>
        </Button>
      </View>
    </AuthShell>
  );
}
