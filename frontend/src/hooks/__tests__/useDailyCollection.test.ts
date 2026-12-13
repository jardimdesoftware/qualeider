import { act, renderHook } from "@testing-library/react";
import { useDailyCollection } from "../useDailyCollection";

describe("useDailyCollection.transformConfirmedItemsToPayload", () => {
  const transform = (items: Parameters<
    ReturnType<typeof useDailyCollection>["transformConfirmedItemsToPayload"]
  >[0]) => {
    const { result } = renderHook(() => useDailyCollection());
    return result.current.transformConfirmedItemsToPayload(items);
  };

  it("envia o teste da caneca e o CMT como resultados separados", () => {
    const payload = transform({
      1: { quantity: 10, mugTestResult: "Positivo", cmtResult: "Suspeito" },
    });

    expect(payload).toEqual([
      { animalId: 1, quantity: 10, cmtResult: "Suspeito", mugTestResult: "Positivo" },
    ]);
  });

  it("os dois testes são opcionais: sem resultado vão como null", () => {
    const payload = transform({ 2: { quantity: 7.5 } });

    expect(payload).toEqual([
      { animalId: 2, quantity: 7.5, cmtResult: null, mugTestResult: null },
    ]);
  });

  it("descarta animais sem litros", () => {
    const payload = transform({
      3: { quantity: 0, mugTestResult: "Negativo" },
      4: { quantity: 5 },
    });

    expect(payload.map((item) => item.animalId)).toEqual([4]);
  });
});

describe("useDailyCollection.validateCollectionItems", () => {
  it("exige pelo menos uma vaca com produção", () => {
    const { result } = renderHook(() => useDailyCollection());
    let validation!: ReturnType<typeof result.current.validateCollectionItems>;
    act(() => {
      validation = result.current.validateCollectionItems([]);
    });

    expect(validation.isValid).toBe(false);
    expect(validation.errors[0].field).toBe("items");
    expect(result.current.validationErrors).toHaveLength(1);
  });

  it("recusa quantidade zero, negativa ou não numérica", () => {
    const { result } = renderHook(() => useDailyCollection());
    let validation!: ReturnType<typeof result.current.validateCollectionItems>;
    act(() => {
      validation = result.current.validateCollectionItems([
        { animalId: 1, quantity: 0 },
        { animalId: 2, quantity: -3 },
        { animalId: 3, quantity: Number.NaN },
      ]);
    });

    expect(validation.isValid).toBe(false);
    expect(validation.errors.map((e) => e.field)).toEqual([
      "items[0].quantity",
      "items[1].quantity",
      "items[2].quantity",
    ]);
  });

  it("aceita itens válidos e limpa os erros", () => {
    const { result } = renderHook(() => useDailyCollection());
    act(() => {
      result.current.validateCollectionItems([]);
    });
    expect(result.current.validationErrors).toHaveLength(1);

    let validation!: ReturnType<typeof result.current.validateCollectionItems>;
    act(() => {
      validation = result.current.validateCollectionItems([{ animalId: 1, quantity: 8.5 }]);
    });
    expect(validation).toEqual({ isValid: true, errors: [] });

    act(() => {
      result.current.validateCollectionItems([]);
      result.current.clearValidationErrors();
    });
    expect(result.current.validationErrors).toEqual([]);
  });
});

describe("useDailyCollection.transformProductionMapToItems", () => {
  it("converte o mapa de texto em itens e descarta vazios ou inválidos", () => {
    const { result } = renderHook(() => useDailyCollection());

    expect(
      result.current.transformProductionMapToItems({ 1: "12.5", 2: "", 3: "abc", 4: "0" }),
    ).toEqual([{ animalId: 1, quantity: 12.5, cmtResult: null, mugTestResult: null }]);
  });
});
