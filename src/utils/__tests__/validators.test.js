import { validateEmail, validatePassword, validateConfirmPassword } from '../validators';

describe('validadores de acceso', () => {
    test.each([['', ''], ['   ', '   '], [null, null]])('rechaza correo vacío o nulo (%s)', (value) => {
        expect(validateEmail(value)).not.toBe('');
    });
    test('acepta correo con espacios externos y rechaza formato inválido', () => {
        expect(validateEmail(' persona@ejemplo.com ')).toBe('');
        expect(validateEmail('persona@')).not.toBe('');
    });
    test.each(['', '   ', null, '12345'])('rechaza contraseña vacía o corta (%s)', (value) => {
        expect(validatePassword(value)).not.toBe('');
    });
    test('valida confirmación y coincidencia', () => {
        expect(validateConfirmPassword('clave123', '')).not.toBe('');
        expect(validateConfirmPassword('clave123', 'clave123')).toBe('');
        expect(validateConfirmPassword('clave123', 'otra123')).not.toBe('');
    });
});
