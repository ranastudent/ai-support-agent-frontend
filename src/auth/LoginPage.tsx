import { Link } from 'react-router';
import { Field } from '../ui/Field';
import { useAuth } from './auth-context';
import { AuthForm } from './AuthForm';
import { GoogleLogin } from './GoogleLogin';

export function LoginPage() {
  const { logIn } = useAuth();

  return (
    <main className="page narrow">
      <title>Log in · AI Support Agent</title>
      <h1>Log in</h1>
      <GoogleLogin>
        <AuthForm
          submitLabel="Log in"
          busyLabel="Logging in…"
          onSubmit={({ email = '', password = '' }) => logIn({ email, password })}
        >
          {(errors) => (
            <>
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
                autoComplete="current-password"
                error={errors.password}
              />
            </>
          )}
        </AuthForm>
      </GoogleLogin>
      <p>
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </main>
  );
}
