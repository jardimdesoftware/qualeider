"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Mail } from "lucide-react";

import { InputField, Divider, ErrorModal } from "@/components/ui";
import { AuthLayout } from "@/components/layout";
import { loginSchema, LoginData } from "@/schemas/auth";
import { getFriendlyErrorMessage } from "@/utils/errorMessage";
import { useLogin } from "@/hooks/queries/useAuth";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL || "/api";

function GoogleLoginError() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  if (!error) return null;

  return (
    <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-center text-sm font-medium text-red-700">
      {error}
    </p>
  );
}

export default function Login() {
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const { mutate: login, isPending } = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<LoginData>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  const isSubmitting = isPending || isFormSubmitting;

  const onSubmit = (data: LoginData) => {
    login(data, {
      onError: (err: any) => {
        console.error(err);
        setErrorMessage(getFriendlyErrorMessage(err));
        setShowErrorModal(true);
      },
    });
  };

  return (
    <AuthLayout
      title="Bem-vindo(a)!"
      subtitle="Entre com sua conta Google do IFPE"
      variant="login"
    >
      <ErrorModal
        isOpen={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        message={errorMessage}
      />

      <Suspense fallback={null}>
        <GoogleLoginError />
      </Suspense>

      {/* Caminho principal: login institucional pelo Google. */}
      <a
        href={`${API_ORIGIN}/auth/google`}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#2f9e41] px-4 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#237a32] focus:outline-none focus:ring-2 focus:ring-[#2f9e41]/40 focus:ring-offset-2"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path
              fill="#4285F4"
              d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47c-.28 1.5-1.13 2.78-2.4 3.63v3.02h3.89c2.28-2.1 3.6-5.2 3.6-8.84z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.89-3.02c-1.08.72-2.45 1.15-4.04 1.15-3.11 0-5.74-2.1-6.68-4.92H1.3v3.09C3.26 21.3 7.3 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.32 14.31A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.58.39-2.31V6.6H1.3A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4.02-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.94 1.19 15.24 0 12 0 7.3 0 3.26 2.7 1.3 6.6l4.02 3.09C6.26 6.87 8.89 4.77 12 4.77z"
            />
          </svg>
        </span>
        Entrar com Google
      </a>
      <p className="mt-2 text-center text-xs text-slate-500">
        Use seu e-mail @ifpe.edu.br ou um e-mail liberado pelo administrador.
      </p>

      <div className="[&>div]:my-6 [&_span]:text-[11px] [&_span]:font-normal">
        <Divider text="OU" />
      </div>

      {/* Caminho secundário: e-mail e senha (admin e login de aluno). */}
      {showEmailForm ? (
        <form
          method="post"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3.5"
        >
          <InputField
            label="E-mail"
            type="email"
            placeholder="seu@email.com"
            autoComplete="email"
            autoFocus
            leadingIcon={<Mail size={16} strokeWidth={1.8} />}
            disabled={isSubmitting}
            error={errors.email?.message}
            className="h-10 rounded-md shadow-none"
            {...register("email")}
          />

          <InputField
            label="Senha"
            showPasswordToggle
            placeholder="Digite sua senha"
            autoComplete="current-password"
            leadingIcon={<LockKeyhole size={16} strokeWidth={1.8} />}
            disabled={isSubmitting}
            error={errors.password?.message}
            className="h-10 rounded-md shadow-none"
            {...register("password")}
          />

          <div className="!-mt-1 text-right">
            <Link
              href="/forgotPassword"
              className="text-xs font-semibold text-[#237a32] transition-colors hover:text-[#185924] hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-10 w-full items-center justify-center rounded-md border border-slate-300 bg-white text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#2f9e41]/35 disabled:opacity-60"
          >
            {isSubmitting ? "Entrando..." : "Entrar com e-mail"}
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowEmailForm(true)}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#2f9e41]/35"
        >
          <Mail size={16} strokeWidth={1.8} />
          Entrar com e-mail e senha
        </button>
      )}
    </AuthLayout>
  );
}
