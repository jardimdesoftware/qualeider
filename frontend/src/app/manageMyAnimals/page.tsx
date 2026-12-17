"use client";

import { useState, useMemo } from "react";
import { useReadOnly } from "@/hooks/useReadOnly";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DashboardLayout } from "@/components/layout";
import { PageHeader } from "@/components/dashboard";
import {
  Button,
  EmptyState,
  ErrorModal,
  ConfirmationModal,
} from "@/components/ui";
import InputField from "@/components/ui/input-field";
import SelectField from "@/components/ui/select-field";
import { LACTATION_OPTIONS, toDateInputValue } from "@/utils/lactation";
import { getLocalDate } from "@/utils/date";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import {
  useUserAnimals,
  useCreateAnimal,
  useUpdateAnimal,
  useDeleteAnimal,
  useInativarAnimal,
} from "@/hooks/queries/useAnimals";
import { useBreeds } from "@/hooks/queries/useBreeds";
import { useAnimalSpecies } from "@/hooks/queries/useAnimalSpecies";
import { Animal } from "@/interfaces/animal";
import { animalSchema, AnimalData } from "@/schemas/animal";
import { Plus, Pencil, Trash2, X, Cat, Search, Hash, Eye } from "lucide-react";

// Utilitario: label de identificacao do animal
function animalLabel(a: Animal): string {
  if (a.tagNumber) return `#${a.tagNumber}${a.name ? ` – ${a.name}` : ""}`;
  return a.name || `Animal ID ${a.id}`;
}

// Modal de criacao / edicao
interface AnimalModalProps {
  isOpen: boolean;
  editingAnimal: Animal | null;
  userId: number;
  animals: Animal[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

function AnimalModal({
  isOpen,
  editingAnimal,
  userId,
  animals,
  onClose,
  onSuccess,
  onError,
}: AnimalModalProps) {
  const isEditing = !!editingAnimal;
  const createAnimal = useCreateAnimal();
  const updateAnimal = useUpdateAnimal();
  const { data: breeds = [], isLoading: loadingBreeds } = useBreeds();
  const { data: species = [], isLoading: loadingSpecies } = useAnimalSpecies();

  const [motherMode, setMotherMode] = useState<
    "none" | "registered" | "unregistered"
  >(() => {
    if (editingAnimal?.motherId) return "registered";
    if (editingAnimal?.motherCode) return "unregistered";
    return "none";
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AnimalData>({
    resolver: zodResolver(animalSchema),
    defaultValues: {
      tagNumber: editingAnimal?.tagNumber ?? "",
      name: editingAnimal?.name ?? "",
      animalSpeciesId: editingAnimal?.animalSpeciesId ?? undefined,
      breedId: editingAnimal?.breedId ?? undefined,
      breed: editingAnimal?.breed ?? "",
      age: editingAnimal?.age ?? 1,
      lactationNumber: editingAnimal?.lactationNumber ?? undefined,
      calvingDate: toDateInputValue(editingAnimal?.calvingDate),
      motherId: editingAnimal?.motherId ?? undefined,
      motherCode: editingAnimal?.motherCode ?? "",
      fatherCode: editingAnimal?.fatherCode ?? "",
    },
  });

  const selectedBreedId = watch("breedId");
  const selectedSpeciesId = watch("animalSpeciesId");
  const selectedMotherId = watch("motherId");
  const selectedLactation = watch("lactationNumber");

  const speciesOptions = species.map((s) => ({
    value: String(s.id),
    label: s.name,
  }));
  const breedOptions = breeds.map((b) => ({
    value: String(b.id),
    label: b.name,
  }));

  const motherOptions = animals
    .filter((a) => a.id !== editingAnimal?.id && a.status === "Active")
    .map((a) => ({ value: String(a.id), label: animalLabel(a) }));

  const handleSpeciesChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setValue("animalSpeciesId", Number(e.target.value), {
      shouldValidate: true,
    });
  };

  const handleBreedChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = Number(e.target.value);
    setValue("breedId", id, { shouldValidate: true });
    const found = breeds.find((b) => b.id === id);
    setValue("breed", found?.name ?? "");
  };

  const handleMotherModeChange = (
    mode: "none" | "registered" | "unregistered",
  ) => {
    setMotherMode(mode);
    if (mode !== "registered") setValue("motherId", undefined);
    if (mode !== "unregistered") setValue("motherCode", "");
  };

  const handleMotherSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setValue("motherId", Number(e.target.value) || undefined, {
      shouldValidate: true,
    });
  };

  const handleLactationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setValue("lactationNumber", Number(e.target.value) || undefined, {
      shouldValidate: true,
    });
  };

  const onSubmit = async (data: AnimalData) => {
    const payload = { ...data };
    // Data vazia não é enviada (o backend recusaria "" como data).
    if (!payload.calvingDate) payload.calvingDate = undefined;
    if (motherMode !== "registered") payload.motherId = undefined;
    if (motherMode !== "unregistered") payload.motherCode = undefined;

    try {
      if (isEditing) {
        await updateAnimal.mutateAsync({ id: editingAnimal.id, data: payload });
        onSuccess("Animal atualizado com sucesso!");
      } else {
        await createAnimal.mutateAsync({ data: payload, userId });
        onSuccess("Animal cadastrado com sucesso!");
      }
      onClose();
    } catch (err: any) {
      onError(
        err?.response?.data?.message || "Ocorreu um erro. Tente novamente.",
      );
    }
  };

  const isPending = createAnimal.isPending || updateAnimal.isPending;
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-slate-800">
            {isEditing ? "Editar Animal" : "Novo Animal"}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">
          <InputField
            label="Numero de identificacao (brinco)"
            placeholder="Ex: 013, 07, A15..."
            error={errors.tagNumber?.message}
            {...register("tagNumber")}
          />

          <InputField
            label="Nome do Animal (opcional)"
            placeholder="Ex: Mimosa, Estrela..."
            error={errors.name?.message}
            {...register("name")}
          />

          <SelectField
            label="Tipo de Animal *"
            placeholder={
              loadingSpecies
                ? "Carregando tipos..."
                : speciesOptions.length === 0
                  ? "Nenhum tipo cadastrado"
                  : "Selecione o tipo"
            }
            disabled={loadingSpecies || speciesOptions.length === 0}
            error={errors.animalSpeciesId?.message}
            options={speciesOptions}
            value={selectedSpeciesId ? String(selectedSpeciesId) : ""}
            onChange={handleSpeciesChange}
          />

          <SelectField
            label="Raca *"
            placeholder={
              loadingBreeds
                ? "Carregando racas..."
                : breedOptions.length === 0
                  ? "Nenhuma raca cadastrada"
                  : "Selecione uma raca"
            }
            disabled={loadingBreeds || breedOptions.length === 0}
            error={errors.breedId?.message}
            options={breedOptions}
            value={selectedBreedId ? String(selectedBreedId) : ""}
            onChange={handleBreedChange}
          />

          <InputField
            label="Idade (anos) *"
            type="number"
            min="0"
            max="30"
            error={errors.age?.message}
            {...register("age", { valueAsNumber: true })}
          />

          <SelectField
            label="Estágio de lactação (opcional)"
            placeholder="Não informado"
            error={errors.lactationNumber?.message}
            options={LACTATION_OPTIONS}
            value={selectedLactation ? String(selectedLactation) : ""}
            onChange={handleLactationChange}
          />

          <InputField
            label="Data do último parto (opcional)"
            type="date"
            max={getLocalDate()}
            error={errors.calvingDate?.message}
            {...register("calvingDate")}
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Mae
            </label>
            <div className="flex gap-2">
              {(["none", "registered", "unregistered"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleMotherModeChange(mode)}
                  className={`flex-1 py-1.5 px-2 text-xs rounded-lg border transition-colors ${
                    motherMode === mode
                      ? "bg-[#2f9e41] text-white border-[#2f9e41]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {mode === "none" && "Nao informar"}
                  {mode === "registered" && "Do rebanho"}
                  {mode === "unregistered" && "Nao cadastrada"}
                </button>
              ))}
            </div>

            {motherMode === "registered" && (
              <SelectField
                label=""
                placeholder={
                  motherOptions.length === 0
                    ? "Nenhum animal cadastrado"
                    : "Selecione a mae"
                }
                disabled={motherOptions.length === 0}
                options={motherOptions}
                value={selectedMotherId ? String(selectedMotherId) : ""}
                onChange={handleMotherSelect}
              />
            )}

            {motherMode === "unregistered" && (
              <InputField
                label=""
                placeholder="Numero da mae (ex: 07)"
                error={errors.motherCode?.message}
                {...register("motherCode")}
              />
            )}
          </div>

          <InputField
            label="Pai / Reprodutor (opcional)"
            placeholder="Ex: 03, Touro Nelore, Semen ref. 123..."
            error={errors.fatherCode?.message}
            {...register("fatherCode")}
          />

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={onClose}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isPending}
            >
              {isEditing ? "Salvar Alteracoes" : "Cadastrar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Pagina principal
export default function ManageAnimals() {
  const router = useRouter();
  const { userId, isLoading: authLoading } = useAuthGuard();
  const { data: animalsRaw = [], isLoading } = useUserAnimals(userId);
  const animals = animalsRaw as Animal[];
  const deleteAnimal = useDeleteAnimal();
  const inativarAnimal = useInativarAnimal();
  const readOnly = useReadOnly();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Animal | null>(null);
  const [confirmInativar, setConfirmInativar] = useState<Animal | null>(null);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [feedback, setFeedback] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error";
  }>({ isOpen: false, title: "", message: "", type: "success" });

  const filtered = useMemo(
    () =>
      animals.filter((a) => {
        if (!showInactive && a.status === "Inactive") return false;
        const q = search.toLowerCase();
        return (
          (a.tagNumber ?? "").toLowerCase().includes(q) ||
          (a.name ?? "").toLowerCase().includes(q) ||
          (a.animalSpecies?.name ?? a.animalType ?? "")
            .toLowerCase()
            .includes(q) ||
          (a.breed ?? "").toLowerCase().includes(q)
        );
      }),
    [animals, search, showInactive],
  );

  const openCreate = () => {
    setEditingAnimal(null);
    setModalOpen(true);
  };
  const openEdit = (a: Animal) => {
    setEditingAnimal(a);
    setModalOpen(true);
  };
  const showFeedback = (
    title: string,
    message: string,
    type: "success" | "error",
  ) => setFeedback({ isOpen: true, title, message, type });

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const animal = confirmDelete;
    setConfirmDelete(null);
    try {
      await deleteAnimal.mutateAsync(animal.id);
      showFeedback("Sucesso!", "Animal excluido com sucesso.", "success");
    } catch (err: any) {
      const rawMsg = err?.response?.data?.message;
      // O backend sempre envia "message" como array (mesmo para erro unico).
      const msg: string = (Array.isArray(rawMsg) ? rawMsg[0] : rawMsg) || "";
      // Compara sem acentos para nao depender de a mensagem do backend
      // vir exatamente com ou sem acentuacao (ex: "histórico" vs "historico").
      const normalizedMsg = msg
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
      if (normalizedMsg.includes("historico de coletas")) {
        setConfirmInativar(animal);
      } else {
        showFeedback("Erro", msg || "Nao foi possivel excluir.", "error");
      }
    }
  };

  const handleConfirmInativar = async () => {
    if (!confirmInativar) return;
    try {
      await inativarAnimal.mutateAsync(confirmInativar.id);
      setConfirmInativar(null);
      showFeedback("Sucesso!", "Animal inativado com sucesso.", "success");
    } catch (err: any) {
      setConfirmInativar(null);
      showFeedback(
        "Erro",
        err?.response?.data?.message || "Nao foi possivel inativar.",
        "error",
      );
    }
  };

  if (authLoading || isLoading) return <DashboardLoading />;

  return (
    <>
      <DashboardLayout>
        <PageHeader
          title="Meus Animais"
          subtitle="Gerencie o rebanho da sua fazenda"
          actions={
            <button
              onClick={() => setShowInactive((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                showInactive
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-white border-gray-300 text-gray-500 hover:border-gray-400"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${showInactive ? "bg-red-500" : "bg-gray-300"}`}
              />
              {showInactive ? "Mostrar apenas ativos" : "Mostrar inativos"}
            </button>
          }
        />

        <div className="flex-1 min-h-0 flex flex-col w-full p-4 md:p-6 max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2 shrink-0">
            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Buscar por numero, nome, tipo ou raca..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent"
              />
            </div>
            {!readOnly && (
              <Button
                variant="primary"
                onClick={openCreate}
                className="flex items-center gap-2 shrink-0"
              >
                <Plus size={16} />
                Novo Animal
              </Button>
            )}
          </div>

          {animals.length === 0 && (
            <EmptyState
              icon={<Cat size={40} className="text-slate-400" />}
              title="Nenhum animal cadastrado"
              description="Cadastre seu primeiro animal para comecar a gerenciar o rebanho."
            />
          )}

          {animals.length > 0 && filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400 text-sm">
              Nenhum resultado para <strong>"{search}"</strong>.
            </div>
          )}

          {filtered.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col min-h-0 flex-1">
              <div className="overflow-auto min-h-0 flex-1">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-gray-50">
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-4 text-left font-semibold text-gray-600">
                        N
                      </th>
                      <th className="px-4 py-4 text-left font-semibold text-gray-600">
                        Nome
                      </th>
                      <th className="px-4 py-4 text-left font-semibold text-gray-600 hidden md:table-cell">
                        Tipo
                      </th>
                      <th className="px-4 py-4 text-left font-semibold text-gray-600 hidden md:table-cell">
                        Raca
                      </th>
                      <th className="px-4 py-4 text-left font-semibold text-gray-600 hidden lg:table-cell">
                        Mae
                      </th>
                      <th className="px-4 py-4 text-left font-semibold text-gray-600 hidden md:table-cell">
                        Idade
                      </th>
                      <th className="px-4 py-4 text-right font-semibold text-gray-600">
                        Acoes
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((animal, index) => (
                      <tr
                        key={animal.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-4 py-4">
                          {animal.tagNumber ? (
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 bg-green-50 border border-green-200 rounded px-2 py-0.5 text-xs">
                              <Hash size={10} />
                              {animal.tagNumber}
                            </span>
                          ) : (
                            <span className="text-slate-300 text-xs font-mono">
                              {index + 1}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">
                              {animal.name || (
                                <span className="text-slate-400 italic font-normal">
                                  Sem nome
                                </span>
                              )}
                            </span>
                            {animal.status === "Inactive" && (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-600 uppercase tracking-wide">
                                Inativo
                              </span>
                            )}
                          </div>
                          <span className="block text-xs text-slate-500 mt-0.5 md:hidden">
                            {animal.animalSpecies?.name ??
                              animal.animalType ??
                              ""}{" "}
                            {animal.breed ? `- ${animal.breed}` : ""} -{" "}
                            {animal.age}a
                          </span>
                        </td>
                        <td className="px-4 py-4 text-slate-600 hidden md:table-cell">
                          {animal.animalSpecies?.name ?? animal.animalType ?? (
                            <span className="text-slate-300 italic"></span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-slate-600 hidden md:table-cell">
                          {animal.breed ?? (
                            <span className="text-slate-300 italic">
                              sem raca
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4 hidden lg:table-cell">
                          {animal.mother ? (
                            <span className="text-slate-600 text-xs">
                              {animal.mother.tagNumber ? (
                                <span className="font-mono font-semibold text-slate-800">
                                  #{animal.mother.tagNumber}
                                </span>
                              ) : (
                                animal.mother.name || `ID ${animal.mother.id}`
                              )}
                            </span>
                          ) : animal.motherCode ? (
                            <span className="text-slate-400 text-xs italic">
                              #{animal.motherCode} (pendente)
                            </span>
                          ) : (
                            <span className="text-slate-200 text-xs"></span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-slate-600 hidden md:table-cell">
                          {animal.age} ano{animal.age !== 1 ? "s" : ""}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() =>
                                router.push(`/manageMyAnimals/${animal.id}`)
                              }
                              className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Ver perfil"
                            >
                              <Eye size={16} />
                            </button>
                            {!readOnly && (
                              <button
                                onClick={() => openEdit(animal)}
                                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                title="Editar"
                              >
                                <Pencil size={16} />
                              </button>
                            )}
                            {!readOnly && (
                              <button
                                onClick={() => setConfirmDelete(animal)}
                                className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Excluir"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 text-xs text-slate-400">
                {filtered.length} animal{filtered.length !== 1 ? "is" : ""}{" "}
                cadastrado{filtered.length !== 1 ? "s" : ""}
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>

      <AnimalModal
        key={editingAnimal?.id ?? "new"}
        isOpen={modalOpen}
        editingAnimal={editingAnimal}
        userId={userId ?? 0}
        animals={animals}
        onClose={() => setModalOpen(false)}
        onSuccess={(msg) => showFeedback("Sucesso!", msg, "success")}
        onError={(msg) => showFeedback("Erro", msg, "error")}
      />

      <ConfirmationModal
        isOpen={!!confirmDelete}
        title="Excluir Animal"
        message={`Tem certeza que deseja excluir o animal ${confirmDelete?.tagNumber ? `#${confirmDelete.tagNumber}` : `"${confirmDelete?.name || "este animal"}"`}? Esta acao nao pode ser desfeita.`}
        confirmText="Sim, Excluir"
        cancelText="Cancelar"
        variant="primary"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <ConfirmationModal
        isOpen={!!confirmInativar}
        title="Inativar Animal"
        message={`O animal ${confirmInativar?.tagNumber ? `#${confirmInativar.tagNumber}` : `"${confirmInativar?.name || "este animal"}"`} possui historico de coletas e nao pode ser excluido. Deseja inativa-lo? Ele deixara de aparecer nas coletas mas o historico sera preservado.`}
        confirmText="Sim, Inativar"
        cancelText="Cancelar"
        variant="primary"
        onConfirm={handleConfirmInativar}
        onCancel={() => setConfirmInativar(null)}
      />

      <ErrorModal
        isOpen={feedback.isOpen}
        onClose={() => setFeedback((prev) => ({ ...prev, isOpen: false }))}
        title={feedback.title}
        message={feedback.message}
        type={feedback.type}
      />
    </>
  );
}
