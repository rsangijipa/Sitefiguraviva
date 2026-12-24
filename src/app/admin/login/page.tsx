"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isSafeInternalPath } from "@/lib/auth/protected-routes";
import { motion } from "framer-motion";
// import { useApp } from '@/context/AppContext';
import { useToast } from "@/context/ToastContext";
import { ArrowLeft } from "lucide-react";
import AuthBackground from "@/components/ui/AuthBackground";

import { useAuth } from "@/context/AuthContext";
import { ensureUserProfileAction } from "@/app/actions/auth";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";

function AdminLoginForm() {
  const [loading, setLoading] = useState(false);
  const { user, isAdmin, loading: authLoading, signOut, signIn } = useAuth();
  const { addToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next");
  const nextPath =
    isSafeInternalPath(requestedNext) && requestedNext.startsWith("/admin")
      ? requestedNext
      : "/admin";

  const isAuthenticated = !!user;
  const isUserAdmin = isAdmin;

  // Auto-redirect to dashboard if authenticated AND admin
  useEffect(() => {
    if (!authLoading && isAuthenticated && isUserAdmin) {
      router.push(nextPath);
    } else if (!authLoading && isAuthenticated && !isUserAdmin) {
      addToast("Acesso negado: Você não é administrador.", "error");
      // Optionally logout
    }
  }, [isAuthenticated, isUserAdmin, authLoading, router, addToast, nextPath]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (
      form.elements.namedItem("email") as HTMLInputElement
    ).value.trim();
    const password = (form.elements.namedItem("password") as HTMLInputElement)
      .value;

    setLoading(true);
    try {
      // 1. Supabase Auth via AuthContext
      const { error } = await signIn(email, password);

      if (error) {
        const message =
          error.code === "invalid_credentials"
            ? "E-mail ou senha incorretos. Confira os dados ou redefina sua senha."
            : error.code === "email_not_confirmed"
              ? "Confirme seu e-mail antes de entrar."
              : "Não foi possível entrar. Tente novamente.";
        addToast(message, "error");
      } else {
        // Ensure profile sync
        const supabase = createSupabaseBrowserClient();
        const {
          data: { session: sbSession },
        } = await supabase.auth.getSession();
        const sync = await ensureUserProfileAction(sbSession?.access_token);
        if (!sync.success) {
          throw new Error(
            "Não foi possível conferir seu perfil. Tente entrar novamente.",
          );
        }

        addToast("Login realizado com sucesso!", "success");
        router.refresh();
        router.push(nextPath);
      }
    } catch (error: any) {
      console.error("Login failed", error);
      addToast(`Falha no login: ${error.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[100svh] items-center justify-center bg-paper px-4 py-20">
      {/* Navigation Button */}
      <button
        onClick={() => router.push("/")}
        className="absolute top-4 left-4 z-20 min-h-11 sm:left-8 flex items-center gap-2 text-primary/40 hover:text-primary transition-colors font-bold uppercase tracking-widest text-xs"
      >
        <ArrowLeft size={16} /> Voltar ao Início
      </button>

      <AuthBackground />

      <motion.div
        data-auth-card
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 w-full max-w-[440px] rounded-[20px] border border-primary/15 bg-[#fffdf9]/95 p-6 text-center shadow-xl sm:p-8"
      >
        {authLoading ? (
          <div className="flex flex-col items-center justify-center py-12 animate-pulse">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-primary/40 text-[10px] uppercase tracking-widest font-bold">
              Verificando acesso...
            </p>
          </div>
        ) : isAuthenticated ? (
          <div className="flex flex-col items-center mb-8 animate-fade-in-up">
            {isAdmin ? (
              <>
                <div className="w-20 h-20 rounded-full mb-6 flex items-center justify-center bg-green-100 text-green-600 border border-green-200 shadow-sm">
                  <span className="text-2xl">✓</span>
                </div>
                <h2 className="font-serif text-2xl text-primary mb-2">
                  Acesso Autorizado
                </h2>
                <p className="text-primary/60 mb-8 text-sm">
                  Você está logado como administrador.
                </p>

                <button
                  onClick={() => router.push(nextPath)}
                  className="w-full bg-primary text-white py-4 rounded-xl font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-gold transition-all shadow-xl"
                >
                  Ir para o Painel
                </button>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full mb-6 flex items-center justify-center bg-amber-100 text-amber-600 border border-amber-200 shadow-sm">
                  <span className="text-2xl">!</span>
                </div>
                <h2 className="font-serif text-2xl text-primary mb-2">
                  Acesso Negado
                </h2>
                <p className="text-primary/60 mb-8 text-sm px-4">
                  Você está logado como <strong>{user?.email}</strong>, mas esta
                  conta não tem permissões de administrador.
                </p>

                <div className="space-y-4 w-full">
                  <button
                    onClick={async () => {
                      try {
                        await signOut();
                      } catch (error) {
                        addToast(
                          error instanceof Error
                            ? error.message
                            : "Não foi possível sair.",
                          "error",
                        );
                      }
                    }}
                    className="w-full bg-red-50 text-red-600 py-4 rounded-xl font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-red-100 transition-all border border-red-100"
                  >
                    Sair e Trocar de Conta
                  </button>
                  <button
                    onClick={() => router.push("/")}
                    className="w-full text-primary/40 hover:text-primary py-2 text-[10px] font-bold uppercase tracking-widest transition-colors"
                  >
                    Voltar ao Site
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col items-center">
              <div className="h-16 w-16 rounded-full mb-4 flex items-center justify-center p-1 border border-primary/10 shadow-xl bg-paper overflow-hidden">
                <img
                  src="/assets/logo.jpeg"
                  alt="Instituto Figura Viva"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <h1 className="font-serif text-3xl text-primary mb-3">
                Figura <span className="font-light text-gold italic">Viva</span>
              </h1>
              <p className="text-primary/40 text-[10px] uppercase tracking-[0.4em] font-bold">
                Ecossistema Digital
              </p>
            </div>

            <div className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4 text-left">
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-[10px] font-bold uppercase tracking-widest text-primary/40 ml-1"
                  >
                    E-mail
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="exemplo@figuraviva.com"
                    required
                    autoComplete="email"
                    className="w-full bg-white/80 border border-gray-200 p-4 rounded-xl text-primary font-medium focus:ring-2 focus:ring-gold outline-none transition-all shadow-sm placeholder:text-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-[10px] font-bold uppercase tracking-widest text-primary/40 ml-1"
                  >
                    Senha
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className="w-full bg-white/80 border border-gray-200 p-4 rounded-xl text-primary font-medium focus:ring-2 focus:ring-gold outline-none transition-all shadow-sm placeholder:text-gray-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full bg-primary text-white py-5 rounded-xl font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-gold transition-all shadow-xl mt-4 ${loading ? "opacity-50 cursor-wait" : ""}`}
                >
                  {loading ? "Verificando..." : "Acessar Painel"}
                </button>
              </form>

              <div className="mt-5 flex flex-col items-center gap-3">
                <div className="w-8 h-[1px] bg-primary/10" />
                <p className="text-[9px] text-primary/30 uppercase font-bold tracking-[0.3em] leading-relaxed max-w-[200px]">
                  Acesso restrito para administradores.
                </p>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

export default function AdminLogin() {
  return (
    <Suspense fallback={null}>
      <AdminLoginForm />
    </Suspense>
  );
}
