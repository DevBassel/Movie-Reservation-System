export type LoginValues = {
  email: string;
  password: string;
};

export type SignupValues = LoginValues & {
  name: string;
  confirmPassword: string;
};

export type LoginErrors = Partial<Record<keyof LoginValues, string>>;
export type SignupErrors = Partial<Record<keyof SignupValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateName(name: string): string | undefined {
  if (!name.trim()) return 'Name is required.';
  if (name.trim().length < 2) return 'Name must be at least 2 characters.';
}

function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.';
}

function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required.';
  if (password.length < 8 || password.length > 16) return 'Password must be 8-16 characters.';
}

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {};

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePassword(values.password);
  if (passwordError) errors.password = passwordError;

  return errors;
}

export function validateSignup(values: SignupValues): SignupErrors {
  const errors: SignupErrors = {};

  const nameError = validateName(values.name);
  if (nameError) errors.name = nameError;

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  const passwordError = validatePassword(values.password);
  if (passwordError) errors.password = passwordError;

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}
