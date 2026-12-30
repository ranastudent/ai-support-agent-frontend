import { Link } from 'react-router';
import { Field } from '../ui/Field';
import { useAuth } from './auth-context';
import { AuthForm } from './AuthForm';
import { GoogleLogin } from './GoogleLogin';

export function SignupPage() {
  const { signUp } = useAuth();

  return (
    <main className="page narrow">
      <title>Create an account · AI Support Agent</title>
      <h1>Create an account</h1>
      <GoogleLogin>
        <AuthForm
          submitLabel="Create account"
          busyLabel="Creating account…"
          onSubmit={({ businessName = '', email = '', password = '' }) =>
            signUp({ businessName, email, password })
          }
        >
          {(errors) => (
            <>
              <Field
                label="Business name"
                name="businessName"
                autoComplete="organization"
                error={errors.businessName}
              />
              <Field
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                error={errors.email}
              />
              <Field
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                hint="At least 10 characters."
                error={errors.password}
              />
            </>
          )}
        </AuthForm>
      </GoogleLogin>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}
