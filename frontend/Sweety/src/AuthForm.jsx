import { useState } from 'react'
import {
  ArrowRight, CircleAlert, CircleCheck, CirclePlay, Eye, EyeOff,
  LoaderCircle, LockKeyhole, Mail, UserRound,
} from 'lucide-react'
import { login, loginToDemo, register } from './auth'

function Field({ name, label, icon: Icon, error, type = 'text', ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className={error ? 'control invalid' : 'control'}>
        <Icon className="field-icon" size={19} aria-hidden="true" />
        <input
          id={name}
          name={name}
          type={visible ? 'text' : type}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          {...inputProps}
        />
        {isPassword && (
          <button
            className="reveal"
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${name === 'confirmPassword' ? 'confirmation ' : ''}password`}
            aria-controls={name}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {error && <p className="field-error" id={`${name}-error`}>{error}</p>}
    </div>
  )
}

function validate({ name, email, password, confirmPassword }, isRegister) {
  const errors = {}
  if (isRegister && !name.trim()) errors.name = 'Enter your full name.'
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (!password) errors.password = 'Enter your password.'
  else if (isRegister && new TextEncoder().encode(password).length > 72) {
    errors.password = 'This password is too long. Use 72 bytes or fewer.'
  }
  if (isRegister && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  return errors
}

export default function AuthForm({ isRegister, registeredEmail, sessionMessage, onLogin, onRegister }) {
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(sessionMessage)
  const [pending, setPending] = useState('')
  const busy = Boolean(pending)

  function handleChange(event) {
    const { name } = event.target
    setMessage('')
    setErrors((current) => {
      const updated = { ...current, [name]: '' }
      if (name === 'password') updated.confirmPassword = ''
      return updated
    })
  }

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const demo = event.nativeEvent.submitter?.value === 'demo'
    const fields = Object.fromEntries(new FormData(form))
    const issues = demo ? {} : validate(fields, isRegister)
    setErrors(issues)
    setMessage('')
    const firstError = Object.keys(issues)[0]
    if (firstError) {
      form.elements.namedItem(firstError).focus()
      return
    }

    setPending(demo ? 'demo' : 'submit')
    try {
      const email = fields.email.trim()
      if (isRegister) {
        await register(fields.name.trim(), email, fields.password)
        onRegister(email)
      } else {
        const user = demo ? await loginToDemo() : await login(email, fields.password)
        onLogin(user)
      }
    } catch (error) {
      if (error.status === 409) {
        setErrors({ email: 'This email is already registered. Log in instead.' })
      } else {
        setMessage(error.message)
      }
    } finally {
      setPending('')
    }
  }

  return (
    <div className="form-content">
      <h1>{isRegister ? 'Create an account' : 'Welcome back'}</h1>
      <p className="subtitle">
        {isRegister ? 'Start tracking your blood glucose with Sweety.' : 'Log in to track your blood glucose.'}
      </p>

      <form method="post" onSubmit={submit} onChange={handleChange} noValidate aria-busy={busy}>
        {message ? (
          <p className="notice alert" role="alert"><CircleAlert size={18} />{message}</p>
        ) : registeredEmail && (
          <p className="notice success" role="status"><CircleCheck size={18} />Account created. Log in to continue.</p>
        )}

        <fieldset disabled={busy}>
          {isRegister && (
            <Field name="name" label="Full name" icon={UserRound} placeholder="Enter your full name"
              autoComplete="name" maxLength={100} error={errors.name} />
          )}
          <Field name="email" label="Email address" type="email" icon={Mail}
            placeholder="you@example.com" autoComplete="email" maxLength={255}
            defaultValue={registeredEmail} error={errors.email} />
          <Field name="password" label="Password" type="password" icon={LockKeyhole}
            placeholder={isRegister ? 'Create a password' : 'Enter your password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'} error={errors.password} />
          {isRegister && (
            <Field name="confirmPassword" label="Confirm password" type="password" icon={LockKeyhole}
              placeholder="Repeat password" autoComplete="new-password" error={errors.confirmPassword} />
          )}
        </fieldset>

        <div className="actions">
          <button className="button primary" type="submit" disabled={busy}>
            {pending === 'submit' ? (
              <><LoaderCircle className="spinner" size={20} />{isRegister ? 'Creating account…' : 'Logging in…'}</>
            ) : (
              <>{isRegister ? 'Create account' : 'Log in'}<ArrowRight size={20} /></>
            )}
          </button>
          {!isRegister && (
            <button className="button secondary" type="submit" value="demo" disabled={busy}>
              {pending === 'demo' ? <LoaderCircle size={20} className="spinner" /> : <CirclePlay size={20} />}
              {pending === 'demo' ? 'Opening demo…' : 'Try demo account'}
            </button>
          )}
        </div>
      </form>

      <p className="switch-form">
        {isRegister ? 'Already have an account?' : 'Don’t have an account?'}{' '}
        <a href={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Sign up'}</a>
      </p>
    </div>
  )
}
