"use client";

import { useUser } from "@/hooks/useUser";

/**
 * Perfil VISUALIZADOR: ve o painel do admin, mas nao altera nada. As telas usam
 * este hook para esconder os botoes de criar, editar e excluir (o backend recusa
 * a escrita de qualquer forma).
 */
export function useReadOnly(): boolean {
  const { data: user } = useUser();
  return user?.role === "VISUALIZADOR";
}
