"use client";

import { useAuth } from "@/context/AuthContext";
import { useState, Suspense, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  ChevronDown,
  Mail,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCourses } from "@/hooks/useContent";
import { Input } from "@/components/ui/Input";
import PageShell from "@/components/ui/PageShell";
import styles from "./AuthPage.module.css";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import { ensureUserProfileAction } from "@/app/actions/auth";
import {
  registerForCourseAction,
  resendConfirmationEmailAction,
} from "@/app/actions/signup";
import { getRedirectPathForRole } from "@/lib/auth/authService";
import { EAD_ENABLED } from "@/config/ead";
import { getAuthIntent, getSafeNextPath } from "@/features/auth/auth-intent";

// Error mapping
const getFriendlyErrorMessage = (code: string) => {
  switch (code) {
    case "auth/invalid-credential":
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "email_not_confirmed":
      return "Confirme seu e-mail antes de entrar. Verifique também a pasta de spam.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
    case "auth/wrong-password":
      return "Senha incorreta.";
    case "auth/user-not-found":
      return "Usuário não encontrado.";
    case "auth/email-already-in-use":
      return "Este e-mail já está em uso.";
    case "auth/weak-password":
      return "A senha é muito fraca.";
    case "auth/popup-closed-by-user":
      return "Login com Google cancelado.";
    case "auth/cancelled-popup-request":
      return null; // Ignore overlap
    case "auth/account-exists-with-different-credential":
      return "Conta já existe com outro método de login.";
    default:
      return "Ocorreu um erro. Tente novamente.";
  }
};

function AuthContent() {
  const {
    signIn,
    user,
    role,
    status,
    isAdmin,
    loading: authLoading,
  } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Helper hook for content (if used)
  const {
    data: allCourses = [],
    isLoading: coursesLoading,
    isError: coursesError,
  } = useCourses();
  const courses = allCourses.filter(
    (course) =>
      course.isPublished &&
      course.status === "open" &&
      course.enrollmentOpen !== false,
  );
  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  const mode = searchParams.get("mode");
  const next = searchParams.get("next") || "";
  const courseId = searchParams.get("courseId");
  const authIntent = getAuthIntent(searchParams);
  const isAdminIntent = authIntent === "admin";

  // 1. Initial State
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [error, setError] = useState(
    searchParams.get("error") === "disabled"
      ? "Sua conta aguarda aprovação administrativa. O acesso será liberado após a análise do Instituto."
      : "",
  );
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  // 2. Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(courseId || "");
  const completedOAuthRedirect = useRef(false);

  // Toggle Mode
  useEffect(() => {
    setIsSignup(mode === "signup");
    setError(
      searchParams.get("error") === "disabled"
        ? "Sua conta aguarda aprovação administrativa. O acesso será liberado após a análise do Instituto."
        : "",
    );
    setRegistrationSubmitted(false);
    setSubmittedEmail("");
    setResendMessage(null);
    setLoading(false);
    setGoogleLoading(false);
    setSignupStep(1);
  }, [mode, searchParams]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const handleResendConfirmation = async () => {
    const target = submittedEmail || email;
    if (!target || resendCooldown > 0) return;
    setResendLoading(true);
    setResendMessage(null);
    try {
      const res = await resendConfirmationEmailAction(target);
      setResendMessage(res.message);
      setResendCooldown(60);
    } catch {
      setResendMessage(
        "Não foi possível reenviar. Tente novamente em instantes.",
      );
    } finally {
      setResendLoading(false);
    }
  };

  const authHref = (signup: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("oauth");
    if (signup) params.set("mode", "signup");
    else params.delete("mode");
    if (selectedCourse) params.set("courseId", selectedCourse);
    return `/auth?${params.toString()}`;
  };

  // Se o usuário já estiver autenticado e acessar a tela de auth diretamente,
  // encaminha para seu respectivo destino (/admin para admins).
  useEffect(() => {
    if (
      !authLoading &&
      user &&
      status === "active" &&
      searchParams.get("oauth") !== "google"
    ) {
      const isUserAdmin = isAdmin || role === "admin";
      const userRole = isUserAdmin ? "admin" : role || "student";
      const targetPath = searchParams.has("next")
        ? getSafeNextPath(next, userRole)
        : getRedirectPathForRole(userRole);
      router.push(targetPath);
    }
  }, [user, isAdmin, role, status, authLoading, next, router, searchParams]);

  const handleSuccess = useCallback(
    async (preferredPath?: string) => {
      try {
        // The httpOnly session cookie is already synced by this point: signIn()
        // (email/password) and finishGoogleSignIn() (OAuth) both await the
        // Supabase-token POST to /api/auth/login before calling handleSuccess.
        const supabase = createSupabaseBrowserClient();
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        // Enforce Profile Sync (SSoT) with token fallback
        const syncResult = await ensureUserProfileAction(
          currentSession?.access_token,
        );
        if (!syncResult.success) {
          // Falling back to "student" here used to silently send an admin
          // whose profile-sync failed into the student portal instead of
          // surfacing the failure. Fail loudly instead: retry is cheap and a
          // mis-synced role is a bigger problem than an extra click.
          console.error("Profile Sync Failed:", syncResult.error);
          setError(
            "Não foi possível sincronizar seu perfil. Tente novamente em instantes.",
          );
          setLoading(false);
          return;
        }

        // Get role from sync result or default
        const isUserAdmin =
          syncResult.user?.role === "admin" ||
          syncResult.user?.role === "administrador";
        const userRole = isUserAdmin
          ? "admin"
          : syncResult.user?.role || "student";

        // D. Redirect Logic
        // Priority 0: Continue the enrollment the account was created for (students only).
        if (preferredPath && !isUserAdmin) {
          router.refresh();
          router.push(preferredPath);
          return;
        }

        const targetPath = searchParams.has("next")
          ? getSafeNextPath(next, userRole)
          : getRedirectPathForRole(userRole);

        // The target layout is a server component gated on the session cookie
        // (requireAdmin/requireSession). A plain client-side push can reuse the
        // Router Cache entry rendered before login, landing on stale/wrong
        // content until a manual refresh. Force a re-fetch first.
        router.refresh();
        router.push(targetPath);
      } catch (err) {
        console.error("Post-Auth Error", err);
        setError("Erro ao finalizar autenticação.");
        setLoading(false);
      }
    },
    [next, router, searchParams],
  );

  useEffect(() => {
    if (
      searchParams.get("oauth") !== "google" ||
      !user ||
      completedOAuthRedirect.current
    ) {
      return;
    }

    completedOAuthRedirect.current = true;

    const finishGoogleSignIn = async () => {
      setLoading(true);
      try {
        // OAuth returns to the browser with a Supabase session, but server
        // actions need its httpOnly mirror before we create/sync the profile.
        const supabase = createSupabaseBrowserClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          throw new Error("Sessão Google não encontrada.");
        }

        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: session.access_token }),
        });

        if (!response.ok) {
          throw new Error("Não foi possível concluir a autenticação.");
        }

        await handleSuccess(
          isSignup && selectedCourse
            ? `/inscricao/${selectedCourse}`
            : undefined,
        );
      } catch (err) {
        console.error("Google sign-in completion failed", err);
        setError("Não foi possível concluir a autenticação com Google.");
        setLoading(false);
      }
    };

    void finishGoogleSignIn();
  }, [handleSuccess, isSignup, searchParams, selectedCourse, user]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isSignup && signupStep === 1) {
      setSignupStep(2);
      return;
    }
    setLoading(true);

    try {
      if (isSignup) {
        // Accounts are created server-side and only in the context of a
        // course, so name/phone are persisted and the request is rate limited.
        const result = await registerForCourseAction({
          fullName,
          phone,
          email,
          password,
          courseId: selectedCourse,
        });

        if (!result.success) {
          setError(result.error || "Não foi possível concluir o cadastro.");
          setLoading(false);
          return;
        }

        setSubmittedEmail(email);
        setRegistrationSubmitted(true);
        setPassword("");
        setLoading(false);
        return;
      }

      const { error: signInError } = await signIn(email, password);
      if (signInError) throw signInError;
      await handleSuccess();
    } catch (err: any) {
      console.error(err);
      const msg = getFriendlyErrorMessage(err.code);
      if (msg) setError(msg);
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError("");

    // Same rule as the e-mail form: new accounts exist because of a course.
    if (isSignup && !selectedCourse) {
      setError("Selecione o curso que deseja cursar para criar sua conta.");
      return;
    }

    setGoogleLoading(true);
    const callbackUrl = new URL("/auth", window.location.origin);
    callbackUrl.search = new URLSearchParams(
      searchParams.toString(),
    ).toString();
    callbackUrl.searchParams.set("oauth", "google");
    if (selectedCourse)
      callbackUrl.searchParams.set("courseId", selectedCourse);
    const timeout = window.setTimeout(() => {
      setGoogleLoading(false);
      setError(
        "O Google não respondeu. Tente novamente ou entre com e-mail e senha.",
      );
    }, 15000);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: googleError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          skipBrowserRedirect: true,
          queryParams: { prompt: "select_account" },
        },
      });
      if (googleError || !data.url)
        throw new Error("Não foi possível iniciar o login com Google.");
      window.location.assign(data.url);
    } catch {
      setError("Não foi possível entrar com Google. Use seu e-mail e senha.");
    } finally {
      window.clearTimeout(timeout);
      setGoogleLoading(false);
    }
  };

  return (
    <PageShell variant="auth" className={styles.shell}>
      <nav className={styles.navigation} aria-label="Voltar ao site">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-paper/95 px-4 py-2 text-sm font-semibold text-primary shadow-sm transition-colors hover:bg-areia focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowRight className="rotate-180" size={16} /> Voltar ao Início
        </Link>
      </nav>

      <div className={styles.layout}>
        {/* A apresentação aparece ao lado do formulário apenas em telas largas. */}
        <aside className="hidden min-w-0 lg:block lg:pr-4">
          <span className="fv-eyebrow mb-6">Instituto Figura Viva</span>
          <p className="font-serif text-4xl font-semibold leading-[1.15] text-primary xl:text-5xl">
            {isAdminIntent && !isSignup
              ? "Gestão cuidadosa para uma experiência que permanece humana."
              : "Um espaço de estudo dedicado à profundidade da relação."}
          </p>
          <p className="fv-lead mt-8">
            {isAdminIntent && !isSignup
              ? "Entre com a conta autorizada para acompanhar conteúdos, turmas e operações do Instituto."
              : "Sua área de aluno reúne as formações em andamento, o material de cada encontro, os certificados e a comunidade do Instituto."}
          </p>
        </aside>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={styles.card}
          data-auth-card
        >
          <div
            className={`${styles.brand} flex flex-col items-center text-center`}
          >
            <div
              className={`${styles.logo} flex h-14 w-14 items-center justify-center rounded-full border border-border bg-paper p-1`}
            >
              <img
                src="/assets/logo.jpeg"
                alt="Instituto Figura Viva"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <h1 className="mb-1 font-serif text-2xl font-bold leading-tight text-primary sm:text-3xl">
              {isSignup
                ? "Criar Conta"
                : isAdminIntent
                  ? "Acesso administrativo"
                  : "Bem-vindo(a)"}
            </h1>
            <p className="text-xs font-semibold uppercase tracking-widest text-text/70">
              {isAdminIntent && !isSignup
                ? "Painel de gestão"
                : "Instituto Figura Viva"}
            </p>
          </div>

          {googleEnabled && !isSignup && (
            <>
              <button
                onClick={handleGoogleAuth}
                disabled={loading || googleLoading}
                className={`${styles.google} flex w-full items-center justify-center gap-3 rounded-md border border-border bg-paper py-3 text-sm font-bold text-text transition-colors hover:border-igarape hover:bg-areia active:scale-[0.98]`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Continuar com Google
              </button>

              <div className={`${styles.divider} relative`}>
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-paper px-2 text-muted">Ou</span>
                </div>
              </div>
            </>
          )}

          {registrationSubmitted && (
            <div className="mb-6 space-y-4" role="status">
              <div className="rounded-xl border border-border bg-areia/60 p-5 text-left space-y-3">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <Mail size={18} />
                  <h2 className="font-serif text-lg leading-tight">
                    Verifique seu e-mail
                  </h2>
                </div>

                <p className="text-sm text-text leading-relaxed">
                  Enviamos uma solicitação de confirmação para o endereço{" "}
                  <strong className="text-primary font-semibold">
                    {submittedEmail || email}
                  </strong>
                  . Acesse sua caixa de entrada e siga as instruções para
                  continuar seu cadastro no Instituto Figura Viva.
                </p>

                <div className="rounded-lg border border-border/80 bg-paper/90 p-3 text-xs text-text/80 space-y-1">
                  <p>
                    • Verifique também sua pasta de <strong>Spam</strong> ou
                    lixo eletrônico.
                  </p>
                  <p>
                    • A aprovação administrativa ocorre após a confirmação do
                    seu e-mail.
                  </p>
                </div>

                <div className="pt-2 border-t border-border/60">
                  {resendMessage && (
                    <p
                      role="status"
                      className="mb-2 rounded-lg bg-paper p-2.5 text-xs font-medium text-text border border-border"
                    >
                      {resendMessage}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resendLoading || resendCooldown > 0}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border bg-paper px-3 text-xs font-semibold text-primary transition-colors hover:bg-areia disabled:opacity-50"
                  >
                    {resendLoading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Mail size={14} />
                    )}
                    {resendCooldown > 0
                      ? `Reenviar e-mail em ${resendCooldown}s`
                      : "Reenviar e-mail de confirmação"}
                  </button>
                </div>
              </div>

              <Link
                href={authHref(false)}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-paper px-4 text-sm font-semibold text-primary hover:bg-areia transition-colors"
              >
                Ir para o login
              </Link>
            </div>
          )}
          {isSignup && !registrationSubmitted && (
            <div className={styles.steps} aria-label="Etapas do cadastro">
              <span aria-current={signupStep === 1 ? "step" : undefined}>
                1. Seus dados
              </span>
              <span aria-current={signupStep === 2 ? "step" : undefined}>
                2. Seu acesso
              </span>
            </div>
          )}
          {!registrationSubmitted && (
            <form onSubmit={handleEmailAuth} className={styles.form}>
              <AnimatePresence mode="wait">
                {isSignup && signupStep === 1 && (
                  <motion.div
                    key="signup-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <Input
                      id="full-name"
                      name="name"
                      label="Nome Completo"
                      minLength={3}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      autoComplete="name"
                    />
                    <Input
                      id="phone"
                      name="phone"
                      label="Telefone (WhatsApp)"
                      type="tel"
                      minLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      placeholder="(00) 00000-0000"
                      autoComplete="tel"
                    />
                    <div className="space-y-1">
                      <label
                        htmlFor="course-interest"
                        className="ml-1 text-sm font-bold text-text"
                      >
                        Curso desejado
                      </label>
                      {coursesLoading ? (
                        <p role="status">Carregando turmas abertas…</p>
                      ) : coursesError ? (
                        <p role="alert">
                          Não foi possível carregar as turmas. Atualize a página
                          para tentar novamente.
                        </p>
                      ) : courses.length > 0 ? (
                        <>
                          <div className="relative">
                            <select
                              id="course-interest"
                              name="course-interest"
                              value={selectedCourse}
                              onChange={(e) =>
                                setSelectedCourse(e.target.value)
                              }
                              required
                              className="h-12 w-full appearance-none rounded-md border border-border bg-paper px-4 text-sm text-text outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                            >
                              <option value="">Selecione um curso...</option>
                              {courses.map((c: any) => (
                                <option key={c.id} value={c.id}>
                                  {c.title}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              size={16}
                              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                            />
                          </div>
                          <p className="ml-1 pt-1 text-sm text-muted">
                            A conta é criada junto com a sua inscrição no curso.
                          </p>
                        </>
                      ) : (
                        <p className="rounded-md border border-border bg-areia p-3 text-xs text-text/80">
                          Não há turmas abertas no momento. Assim que uma nova
                          turma for anunciada, a inscrição ficará disponível
                          aqui.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {(!isSignup || signupStep === 2) && (
                <>
                  {isSignup && (
                    <div className="rounded-xl border border-border bg-areia p-3 text-sm">
                      <p className="font-semibold">
                        {courses.find((course) => course.id === selectedCourse)
                          ?.title || "Curso selecionado"}
                      </p>
                      <p className="mt-1 text-muted">
                        Confira seu e-mail: o link para continuar a inscrição
                        será enviado para ele.
                      </p>
                    </div>
                  )}
                  <Input
                    id="email"
                    name="email"
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />

                  <div className="space-y-1">
                    <div className="relative">
                      <Input
                        id="password"
                        name="password"
                        label="Senha"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="pr-12"
                        autoComplete={
                          isSignup ? "new-password" : "current-password"
                        }
                        minLength={isSignup ? 8 : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={
                          showPassword ? "Ocultar senha" : "Mostrar senha"
                        }
                        aria-pressed={showPassword}
                        className="absolute bottom-0.5 right-1 inline-flex h-11 w-11 items-center justify-center rounded-md text-primary/70 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {showPassword ? (
                          <EyeOff size={18} aria-hidden="true" />
                        ) : (
                          <Eye size={18} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {!isSignup && (
                      <div className="text-right">
                        <Link
                          href={`/auth/reset-password?${new URLSearchParams(searchParams.toString()).toString()}`}
                          className={`${styles.forgot} inline-flex min-h-8 items-center text-xs font-semibold text-primary underline-offset-4 hover:underline`}
                        >
                          Esqueceu a senha?
                        </Link>
                      </div>
                    )}
                  </div>

                  {isSignup && (
                    <p className="text-sm text-muted">
                      Use pelo menos 8 caracteres para a senha.
                    </p>
                  )}
                </>
              )}
              {error && (
                <div
                  role="alert"
                  className="rounded-md border border-terra/40 bg-terra/5 p-3 text-center text-xs font-medium text-terra"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  loading ||
                  googleLoading ||
                  registrationSubmitted ||
                  (isSignup &&
                    (!selectedCourse ||
                      !courses.some((course) => course.id === selectedCourse)))
                }
                className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : isSignup ? (
                  signupStep === 1 ? (
                    "Continuar"
                  ) : (
                    "Criar conta e continuar inscrição"
                  )
                ) : (
                  "Entrar"
                )}
              </button>
              {isSignup && signupStep === 2 && (
                <button
                  type="button"
                  className="min-h-11 text-sm font-semibold text-primary"
                  onClick={() => {
                    setSignupStep(1);
                    setError("");
                  }}
                >
                  Voltar aos seus dados
                </button>
              )}
            </form>
          )}

          {EAD_ENABLED && (
            <>
              <div
                className={`${styles.switcher} border-t border-border/70 text-center`}
              >
                <button
                  onClick={() => router.push(authHref(!isSignup))}
                  className="text-sm text-text/80 transition-colors hover:text-primary"
                >
                  {isSignup ? (
                    <>
                      Já tem conta?{" "}
                      <span className="font-bold underline">Faça Login</span>
                    </>
                  ) : (
                    <>
                      Não tem conta?{" "}
                      <span className="font-bold underline">Cadastre-se</span>
                    </>
                  )}
                </button>
              </div>

              <div className={`${styles.access} text-center`}>
                <Link
                  href={isAdminIntent ? "/auth" : "/auth?next=%2Fadmin"}
                  className="inline-flex min-h-8 items-center text-xs font-medium text-text/70 transition-colors hover:text-primary hover:underline"
                >
                  {isAdminIntent ? "Acesso de aluno" : "Acesso administrativo"}
                </Link>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </PageShell>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper">
          <Loader2 className="animate-spin text-primary" />
        </div>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
