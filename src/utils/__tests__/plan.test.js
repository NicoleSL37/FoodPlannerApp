import { countPlanned, dateKey, getMealDateTime, toPlanMeal } from '../plan';

describe('utilidades del plan', () => {
    test('formatea fecha local con ceros', () => {
        expect(dateKey(new Date(2026, 0, 2))).toBe('2026-01-02');
    });
    test('maneja planes vacíos y horarios inválidos', () => {
        expect(countPlanned(null)).toBe(0);
        expect(countPlanned({ desayuno: {} })).toBe(1);
        expect(getMealDateTime(null, 'desayuno')).toBeNull();
        expect(getMealDateTime('2026-02-31', 'desayuno')).toBeNull();
        expect(getMealDateTime('2026-02-28', 'inexistente')).toBeNull();
    });
    test('crea resumen y maneja receta nula', () => {
        expect(toPlanMeal(null)).toBeNull();
        expect(toPlanMeal({ id: '1', title: 'Sopa' })).toMatchObject({ id: '1', title: 'Sopa', image: null });
    });
});
