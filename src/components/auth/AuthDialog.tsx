"use client";

import { Check, Circle, LogIn, ShieldCheck, Sparkles, X } from "lucide-react";
import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  requestPasswordResetAction,
  resendVerificationAction,
  signInWithGoogleTo,
  signInWithPassword,
  signInWithPatreonTo,
  signUpWithPassword,
  type AuthFormState,
} from "@/lib/auth/actions";
import { suggestEmailFix } from "@/lib/auth/emailSuggestions";
import { emailSchema, getPasswordChecks, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/schemas";
import { displayNameSchema } from "@/lib/community/postSchema";
import { FormStatus, INPUT_BASE } from "@/components/ui/FormFields";

type View = "login" | "signup" | "forgot";

const INITIAL: AuthFormState = { status: "idle" };

const TRIGGER =
  "group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 py-1.5 pl-1.5 pr-5 text-sm font-semibold text-white shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:border-[#b5f5da]/50 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const SUBMIT =
  "w-full rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40";

const SOCIAL =
  "flex w-full items-center justify-center gap-3 rounded-full px-6 py-3.5 text-sm font-semibold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl";

const TAB_BASE = "flex-1 rounded-full px-4 py-2 text-sm font-semibold transition";
const SCROLLBAR = "[scrollbar-width:thin] [scrollbar-color:rgba(181,245,218,0.35)_transparent]";
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Maps every form state onto the shared status line, which knows only idle, ok, and error. */
function feedback(state: AuthFormState): { status: "idle" | "ok" | "error"; message?: string } {
  if (state.status === "idle") return { status: "idle" };
  return { status: state.status, message: state.message };
}

/** The Google "G" mark, drawn in one colour so it follows the button's text colour. */
function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.8 19.8 8.1 22 12 22zM6.4 13.9c-.2-.6-.3-1.3-.3-1.9s.1-1.3.3-1.9V7.5H3.1C2.4 8.9 2 10.4 2 12s.4 3.1 1.1 4.5l3.3-2.6zM12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9C16.9 2.9 14.6 2 12 2 8.1 2 4.8 4.2 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z"
      />
    </svg>
  );
}

interface AuthDialogProps {
  readonly redirectTo: string;
  /** Text of the default trigger button. Ignored when `trigger` is given. */
  readonly label?: string;
  /** Which tab opens first. Create account is used by the Community tile and link for visitors who are not signed in. */
  readonly defaultView?: "login" | "signup";
  /** Custom content for the trigger, such as a home page tile. Replaces the default pill. */
  readonly trigger?: ReactNode;
  /** Classes for the trigger. Use with `trigger` to style it as a tile or a menu row. */
  readonly triggerClassName?: string;
}

export function AuthDialog({
  redirectTo,
  label = "Sign up / Log in",
  defaultView = "login",
  trigger,
  triggerClassName,
}: AuthDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<View>(defaultView);
  /** Changing this remounts the sign-up form, which clears any old "check your inbox" result. */
  const [signupKey, setSignupKey] = useState(0);
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function closeDialog(): void {
    setIsOpen(false);
    setView(defaultView);
    setSignupKey((key) => key + 1);
  }

  function openSignup(): void {
    setView("signup");
    setSignupKey((key) => key + 1);
  }

  function openLogin(): void {
    setView("login");
  }

  // Portals need `document`, which does not exist during server rendering.
  useEffect(() => {
    setMounted(true);
  }, []);

  // While open: lock page scroll, close on Escape, keep Tab inside the dialog, and return focus to the trigger on close.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen(false);
        setView(defaultView);
        setSignupKey((key) => key + 1);
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /**
   * The dialog is rendered in a portal on document.body. Pages like the pen pal office place this
   * component inside panels that use backdrop-blur, overflow-hidden, or transforms. Those trap `fixed`
   * children inside the panel, so the dialog opened inside the box instead of over the screen.
   * The `dark` class is repeated here because the portal sits outside the page's `.dark` wrapper.
   */
  const dialog = isOpen ? (
    <div className="dark fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        aria-label="Close sign in"
        onClick={closeDialog}
        tabIndex={-1}
        className="absolute inset-0 bg-[#140f2a]/75 backdrop-blur-sm"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative grid max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[#241a40] shadow-2xl md:grid-cols-2 md:overflow-hidden ${SCROLLBAR}`}
      >
        <button
          type="button"
          onClick={closeDialog}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-br from-[#2d2254] via-[#241a40] to-[#1d1636] p-7 sm:p-9">
          <p className="text-[11px] uppercase tracking-[0.25em] text-white/50">Welcome to SoulNest</p>
          <h2 id={titleId} className="mt-2 font-serif text-3xl font-semibold leading-tight text-white">
            Sign in to continue
          </h2>

          <ul className="mt-6 space-y-3 text-sm text-white/75">
            <li className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
              Start free with community, play, and public letters. Upgrade any time.
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
              Payments stay on Patreon. We never see your card.
            </li>
          </ul>

          <div className="mt-8 space-y-3">
            <form action={signInWithPatreonTo}>
              <input type="hidden" name="redirectTo" value={redirectTo} />
              <button type="submit" className={`${SOCIAL} bg-white text-[#2a1f4a]`}>
                Continue with Patreon
              </button>
            </form>

            <form action={signInWithGoogleTo}>
              <input type="hidden" name="redirectTo" value={redirectTo} />
              <button
                type="submit"
                className={`${SOCIAL} border border-white/20 bg-white/10 text-white hover:bg-white/15`}
              >
                <GoogleGlyph />
                Continue with Google
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-xs text-white/45">
            Patreon is best for subscribers. Google and email work for everyone.
          </p>
        </div>

        <div className="relative border-t border-white/10 p-7 sm:p-9 md:border-l md:border-t-0">
          <p className="mb-4 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-white/40">
            <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
            Or use email
            <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
          </p>

          {view === "forgot" ? (
            <>
              <button type="button" onClick={openLogin} className="mb-4 text-xs text-white/55 hover:text-white">
                ‹ Back to log in
              </button>
              <ForgotForm />
            </>
          ) : (
            <>
              <div role="tablist" aria-label="Email account" className="flex rounded-full bg-white/5 p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "login"}
                  onClick={openLogin}
                  className={`${TAB_BASE} ${view === "login" ? "bg-white/15 text-white" : "text-white/55 hover:text-white"}`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "signup"}
                  onClick={openSignup}
                  className={`${TAB_BASE} ${view === "signup" ? "bg-white/15 text-white" : "text-white/55 hover:text-white"}`}
                >
                  Create account
                </button>
              </div>

              <div className="mt-6">
                {view === "login" ? (
                  <LoginForm redirectTo={redirectTo} onForgot={() => setView("forgot")} />
                ) : (
                  <SignupForm key={signupKey} redirectTo={redirectTo} onGoToLogin={openLogin} />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setView(defaultView);
          setIsOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={triggerClassName ?? TRIGGER}
      >
        {trigger ?? (
          <>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] text-[#2a1f4a] transition group-hover:rotate-12">
              <LogIn className="h-4 w-4" aria-hidden="true" />
            </span>
            {label}
          </>
        )}
      </button>

      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly error?: string | null;
}

function Field({ label, error, id: idProp, ...input }: FieldProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-white/85">
        {label}
        <span className="ml-0.5 text-[#ffb8d6]" aria-hidden="true">
          *
        </span>
        <span className="sr-only"> (required)</span>
      </label>
      <input
        id={id}
        required
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${INPUT_BASE} ${error ? "border-rose-300/60 focus:border-rose-300/60" : ""}`}
        {...input}
      />
      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function PasswordChecklist({ password, email }: { readonly password: string; readonly email: string }) {
  if (password.length === 0) return null;
  const checks = getPasswordChecks(password, email);

  return (
    <ul
      aria-label="Password requirements"
      className="grid grid-cols-1 gap-1.5 rounded-xl bg-white/[0.04] p-3 sm:grid-cols-2"
    >
      {checks.map((check) => (
        <li
          key={check.id}
          className={`flex items-center gap-2 text-xs transition-colors ${check.passed ? "text-[#b5f5da]" : "text-white/50"}`}
        >
          {check.passed ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{check.label}</span>
          <span className="sr-only">{check.passed ? "(met)" : "(not met)"}</span>
        </li>
      ))}
    </ul>
  );
}

/** Asks for a new verification email. Gives the same reply for every address, so it reveals nothing. */
function ResendForm({ email, canSend }: { readonly email: string; readonly canSend: boolean }) {
  const [state, action, isPending] = useActionState(resendVerificationAction, INITIAL);

  return (
    <form action={action} className="rounded-xl bg-white/[0.04] p-3">
      <input type="hidden" name="email" value={email} />
      <p className="mb-2 text-xs text-white/55">Didn&apos;t get the email? Check your spam folder, or send it again.</p>
      <button
        type="submit"
        disabled={isPending || !canSend}
        className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
      >
        {isPending ? "Sending..." : "Resend verification email"}
      </button>
      <div className="mt-2">
        <FormStatus {...feedback(state)} />
      </div>
    </form>
  );
}

function LoginForm({ redirectTo, onForgot }: { readonly redirectTo: string; readonly onForgot: () => void }) {
  const [state, formAction, isPending] = useActionState(signInWithPassword, INITIAL);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const emailCheck = emailSchema.safeParse(email);
  const showEmailError = !emailCheck.success && (submitAttempted || (emailTouched && email.length > 0));
  const emailError = showEmailError ? (emailCheck.error?.issues[0]?.message ?? null) : null;

  const canSubmit = emailCheck.success && password.length > 0 && !isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    if (!canSubmit) {
      event.preventDefault();
      setSubmitAttempted(true);
    }
  }

  return (
    <div className="space-y-4">
      <form action={formAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <input type="hidden" name="redirectTo" value={redirectTo} />

        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setEmailTouched(true)}
          error={emailError}
        />

        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          maxLength={MAX_PASSWORD_LENGTH}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={submitAttempted && password.length === 0 ? "Please enter your password." : null}
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onForgot}
            className="text-xs text-white/55 underline-offset-4 hover:text-white hover:underline"
          >
            Forgot password?
          </button>
        </div>

        <FormStatus {...feedback(state)} />

        <button
          type="submit"
          aria-disabled={!canSubmit}
          disabled={isPending}
          className={`${SUBMIT} aria-disabled:translate-y-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
        >
          {isPending ? "Logging in..." : "Log in"}
        </button>
      </form>

      <ResendForm email={email} canSend={emailCheck.success} />
    </div>
  );
}

function ForgotForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, INITIAL);
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);

  const emailCheck = emailSchema.safeParse(email);
  const emailError =
    touched && email.length > 0 && !emailCheck.success ? (emailCheck.error?.issues[0]?.message ?? null) : null;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <h3 className="font-serif text-xl font-semibold text-white">Reset your password</h3>
        <p className="mt-1 text-xs leading-relaxed text-white/55">
          Enter your email and we&apos;ll send a link to choose a new password. The link works for one hour.
        </p>
      </div>

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onBlur={() => setTouched(true)}
        error={emailError}
      />

      <FormStatus {...feedback(state)} />

      <button type="submit" disabled={!emailCheck.success || isPending} className={SUBMIT}>
        {isPending ? "Sending..." : "Send reset link"}
      </button>
    </form>
  );
}

function SignupForm({ redirectTo, onGoToLogin }: { readonly redirectTo: string; readonly onGoToLogin: () => void }) {
  const [state, formAction, isPending] = useActionState(signUpWithPassword, INITIAL);
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ name: false, displayName: false, email: false, password: false });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const emailCheck = emailSchema.safeParse(email);
  const nameValid = name.trim().length >= 2;
  const displayCheck = displayNameSchema.safeParse({ name: displayName });
  const passwordValid = getPasswordChecks(password, email).every((check) => check.passed);
  const isValid = nameValid && displayCheck.success && emailCheck.success && passwordValid;

  const nameError =
    !nameValid && name.length > 0 && (touched.name || submitAttempted)
      ? "Please enter your name (at least 2 characters)."
      : submitAttempted && name.length === 0
        ? "Please enter your name."
        : null;

  const displayError =
    !displayCheck.success && displayName.length > 0 && (touched.displayName || submitAttempted)
      ? (displayCheck.error?.issues[0]?.message ?? null)
      : submitAttempted && displayName.length === 0
        ? "Please choose a display name."
        : null;

  const emailError =
    !emailCheck.success && email.length > 0 && (touched.email || submitAttempted)
      ? (emailCheck.error?.issues[0]?.message ?? null)
      : submitAttempted && email.length === 0
        ? "Please enter your email address."
        : null;

  const passwordError =
    !passwordValid && password.length > 0 && (touched.password || submitAttempted)
      ? "Your password doesn't meet every requirement yet."
      : submitAttempted && password.length === 0
        ? "Please create a password."
        : null;

  const typoSuggestion = email ? suggestEmailFix(email) : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    if (!isValid || isPending) {
      event.preventDefault();
      setSubmitAttempted(true);
    }
  }

  // After a successful sign-up, show where the email was sent, with a way to get it again and a way to log in.
  if (state.status === "ok") {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#b5f5da]/15 text-[#b5f5da]">
          <Check className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <p className="font-serif text-xl text-white">Check your inbox</p>
          <p className="mt-2 text-sm leading-relaxed text-white/60">
            We&apos;ve sent a confirmation link to <span className="text-white/85">{email}</span>. Open it to finish
            creating your account, then log in.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToLogin}
          className="w-full rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5"
        >
          I&apos;ve confirmed my email. Log in
        </button>
        <ResendForm email={email} canSend />
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="redirectTo" value={redirectTo} />

      <Field
        label="Your name"
        name="name"
        autoComplete="name"
        maxLength={80}
        placeholder="Your full name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
        error={nameError}
      />

      <Field
        label="Display name"
        name="displayName"
        autoComplete="nickname"
        maxLength={24}
        placeholder="How you'll appear in the community"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        onBlur={() => setTouched((t) => ({ ...t, displayName: true }))}
        error={displayError}
      />

      <div className="space-y-1.5">
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          error={emailError}
        />
        {typoSuggestion && !emailError ? (
          <button
            type="button"
            onClick={() => setEmail(typoSuggestion)}
            className="text-xs text-[#ffd29a] underline-offset-4 hover:underline"
          >
            Did you mean {typoSuggestion}? Tap to fix
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={MAX_PASSWORD_LENGTH}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          error={passwordError}
        />
        <PasswordChecklist password={password} email={email} />
      </div>

      <FormStatus {...feedback(state)} />

      <button
        type="submit"
        aria-disabled={!isValid}
        disabled={isPending}
        className={`${SUBMIT} aria-disabled:translate-y-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
      >
        {isPending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}