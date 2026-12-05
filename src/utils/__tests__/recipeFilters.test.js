import { describePreferences, filterRecipes, getAllergyConflicts } from '../recipeFilters';

describe('filtros de recetas', () => {
    const recipes = [
        { id: '1', diets: ['Vegano'], allergens: [] },
        { id: '2', diets: ['Vegetariano'], allergens: ['Lactosa'] },
        { id: '3', diets: null, allergens: null },
    ];
    test('aplica dieta y alergia, y conserva datos desconocidos', () => {
        expect(filterRecipes(recipes, { diet: 'Vegano', allergies: ['Sin Lactosa'] }).map((x) => x.id)).toEqual(['1', '3']);
    });
    test('tolera colecciones y filtros nulos', () => {
        expect(filterRecipes(null)).toEqual([]);
        expect(filterRecipes(recipes, { allergies: null })).toHaveLength(3);
        expect(getAllergyConflicts(null, null)).toEqual([]);
        expect(describePreferences('Tradicional', null)).toBe('');
    });
});
