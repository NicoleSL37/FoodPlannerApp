import React, { useContext, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Alert } from 'react-native';
import { UserContext } from '../context/UserContext';
import {
  validateName,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
} from '../utils/validators';
import { colors } from '../theme/colors';
import { Screen, BrandLogo, FormInput, PrimaryButton } from '../components';
import { logger, maskEmail } from '../utils/logger';
import { createCredential, hasCredential } from '../storage/credentialStorage';

export default function RegisterScreen({ navigation }) {
  const { signIn } = useContext(UserContext);

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);

  // Actualiza un campo y borra su error mientras el usuario escribe
  const setField = (field) => (value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleRegister = async () => {
    const currentErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    };
    setErrors(currentErrors);

    if (Object.values(currentErrors).some(Boolean)) {
      logger.warn('app', 'Registro rechazado por campos vacíos o inválidos.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = form.email.trim();
      if (await hasCredential(cleanEmail)) {
        setErrors((prev) => ({ ...prev, email: 'Ya existe una cuenta con ese correo' }));
        return;
      }
      if (!await createCredential(cleanEmail, form.password, form.name.trim())) {
        throw new Error('No se pudo guardar la credencial local.');
      }
      logger.info('autenticacion', `Registro local creado para ${maskEmail(cleanEmail)}.`);
      // Los datos se recuperan por correo; un registro no borra preferencias ni recetas existentes.
      await signIn({ name: form.name.trim(), email: cleanEmail });
      // Pasa al cuestionario de onboarding (dieta -> alergias)
      navigation.navigate('DietaryPreferences', { mode: 'onboarding' });
    } catch (error) {
      logger.error('app', 'No se pudo crear la cuenta local.');
      Alert.alert('No se pudo crear la cuenta', 'Revisa los datos e inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen maxContentWidth={480} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <BrandLogo compact subtitle="Crea tu cuenta para empezar" />

          <View style={styles.form}>
            <FormInput
              label="Nombre Completo"
              icon="user"
              placeholder="Ej. Alex Morales"
              value={form.name}
              onChangeText={setField('name')}
              error={errors.name}
            />
            <FormInput
              label="Correo electrónico"
              icon="mail"
              placeholder="ejemplo@correo.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={form.email}
              onChangeText={setField('email')}
              error={errors.email}
            />
            <FormInput
              label="Contraseña"
              icon="lock"
              placeholder="Mínimo 6 caracteres"
              secureTextEntry
              value={form.password}
              onChangeText={setField('password')}
              error={errors.password}
            />
            <FormInput
              label="Confirmar Contraseña"
              icon="shield"
              placeholder="Repite tu contraseña"
              secureTextEntry
              value={form.confirmPassword}
              onChangeText={setField('confirmPassword')}
              error={errors.confirmPassword}
            />

            <PrimaryButton title="Crear Cuenta" icon="arrow-right" onPress={handleRegister} disabled={submitting} style={styles.submit} />
          </View>

          <TouchableOpacity style={styles.loginLinkButton} onPress={() => navigation.goBack()}>
            <Text style={styles.loginLinkText}>
              ¿Ya tienes cuenta? <Text style={styles.loginLinkTextBold}>Inicia Sesión</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
  },
  form: { width: '100%' },
  submit: { marginTop: 10 },
  loginLinkButton: { alignItems: 'center', marginTop: 24, paddingBottom: 10 },
  loginLinkText: { color: colors.text, fontSize: 12, opacity: 0.7 },
  loginLinkTextBold: { fontWeight: '900', color: colors.text, opacity: 1 },
});
