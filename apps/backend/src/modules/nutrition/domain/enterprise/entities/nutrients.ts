/** Calorias (kcal) e macros (g). Num alimento, são os valores de 100 g. */
export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const ZERO_NUTRIENTS: Nutrients = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/** Uma casa decimal, como os valores são mostrados. */
export const round1 = (value: number) => Math.round(value * 10) / 10;

/** Valores de 100 g levados para a quantidade comida. */
export function scaleNutrients(per100g: Nutrients, grams: number): Nutrients {
  const factor = grams / 100;
  return {
    calories: per100g.calories * factor,
    protein: per100g.protein * factor,
    carbs: per100g.carbs * factor,
    fat: per100g.fat * factor,
  };
}

/** Soma (sem arredondar: arredonde só o resultado final). */
export function sumNutrients(items: Nutrients[]): Nutrients {
  return items.reduce(
    (total, item) => ({
      calories: total.calories + item.calories,
      protein: total.protein + item.protein,
      carbs: total.carbs + item.carbs,
      fat: total.fat + item.fat,
    }),
    ZERO_NUTRIENTS,
  );
}

export function roundNutrients(value: Nutrients): Nutrients {
  return { calories: round1(value.calories), protein: round1(value.protein), carbs: round1(value.carbs), fat: round1(value.fat) };
}
