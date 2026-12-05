import { inferAllergens, inferDiets, mapMealToRecipe, mapSummaryToRecipe, splitInstructions } from '../mealMapper';

describe('transformación de recetas', () => {
    test('convierte ingredientes, categoría y pasos', () => {
        const recipe = mapMealToRecipe({ idMeal: '42', strMeal: 'Pasta', strCategory: 'Pasta', strIngredient1: 'Milk', strMeasure1: '1 cup', strInstructions: 'STEP 1\nMix.' });
        expect(recipe).toMatchObject({ id: '42', title: 'Pasta', ingredients: ['1 cup Milk'], isPartial: false });
        expect(recipe.allergens).toContain('Lactosa');
        expect(recipe.steps).toEqual(['Mix.']);
    });
    test('maneja texto, listas y campos vacíos', () => {
        expect(splitInstructions(null)).toEqual([]);
        expect(inferAllergens(null)).toEqual([]);
        expect(inferDiets('Miscellaneous', null)).toContain('Vegano');
        expect(mapSummaryToRecipe({ idMeal: 7 }, 'Chicken')).toMatchObject({ id: '7', isPartial: true, allergens: null });
    });
});
