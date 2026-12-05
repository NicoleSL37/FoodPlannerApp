import React from 'react';
import { View, StatusBar, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';

/**
 * Contenedor base de cada pantalla: fondo y StatusBar, con ancho máximo opcional.
 * Usa flex: 1 para adaptarse al alto real de cada dispositivo (sin alturas fijas).
 */
export default function Screen({ children, style, maxContentWidth }) {
    return (
        <View style={[styles.root, maxContentWidth ? { maxWidth: maxContentWidth } : null, style]}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        width: '100%',
        alignSelf: 'center',
        backgroundColor: colors.background,
        overflow: 'hidden',
    },
});
