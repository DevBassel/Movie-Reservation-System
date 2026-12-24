import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, CircleCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { toApiError } from '@/api';
import { AuthField } from '@/components/auth/auth-field';
import { AuthShell } from '@/components/auth/auth-shell';
import { FormError } from '@/components/auth/form-error';
import { validateLogin, type LoginErrors } from '@/components/auth/validation';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/hooks/use-auth';
import { getReturnToHref, getReturnToParam } from '@/lib/auth-return';

export function SignInScreen() {
  const { isAuthenticated, login } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    registered?: string;
    returnTo?: string | string[];
  }>();
  const returnTo = getReturnToParam(params.returnTo);
  const returnToHref = getReturnToHref(params.returnTo);
  const paramEmail = typeof params.email === 'string' ? params.email : '';
  const [lastParamEmail, setLastParamEmail] = useState(paramEmail);
  const [email, setEmail] = useState(paramEmail);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (paramEmail !== lastParamEmail) {
    setLastParamEmail(paramEmail);
    if (paramEmail) {
      setEmail(paramEmail);
      if (errors.email) setErrors((current) => ({ ...current, email: undefined }));
    }
  }

  const showRegisteredNotice = params.registered === '1';

  if (isAuthenticated) {
    return <Redirect href={returnToHref} />;
  }

  const clearFieldError = (field: keyof LoginErrors) => {
    setFormError(null);
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const nextErrors = validateLogin({ email, password });
    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await login({ email: email.trim().toLowerCase(), password });
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to book seats and find your tickets.">
      {showRegisteredNotice ? (
        <View className="border-success/40 bg-success/10 flex-row items-start gap-2 rounded-md border p-3">
          <Icon as={CircleCheck} className="text-success mt-0.5 size-4" />
          <Text className="text-success flex-1 text-sm">Account created. Sign in to continue.</Text>
        </View>
      ) : null}

      <FormError message={formError} />

      <View className="gap-4">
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
          autoComplete="current-password"
          autoCorrect={false}
          editable={!isSubmitting}
          error={errors.password}
          placeholder="8-16 characters"
          returnKeyType="done"
          secureTextEntry
          textContentType="password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearFieldError('password');
          }}
          onSubmitEditing={() => void handleSubmit()}
        />
      </View>

      <Button size="lg" disabled={isSubmitting} onPress={() => void handleSubmit()}>
        <Text>{isSubmitting ? 'Signing in...' : 'Sign in'}</Text>
        {!isSubmitting ? <Icon as={ArrowRight} /> : null}
      </Button>

      <View className="flex-row flex-wrap items-center justify-center gap-1">
        <Text variant="muted">New to Movie Reservation?</Text>
        <Button
          variant="link"
          size="sm"
          className="px-1"
          disabled={isSubmitting}
          onPress={() =>
            router.push({
              pathname: '/sign-up',
              params: returnTo ? { returnTo } : {},
            })
          }>
          <Text>Create an account</Text>
        </Button>
      </View>
    </AuthShell>
  );
}
