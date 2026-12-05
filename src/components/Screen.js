import React from 'react';
import { View, StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

/**
 * Contenedor base de cada pantalla: fondo y StatusBar, con ancho máximo opcional.
 * Usa flex: 1 para adaptarse al alto real de cada dispositivo (sin alturas fijas).
 */
export default function Screen({
    children,
    style,
    maxContentWidth,
    edges = ['top'],
    ignoreTopInset = false,
    translucentStatusBar = false,
}) {
    const insets = useSafeAreaInsets();
    const designStyle = StyleSheet.flatten(style) || {};
    const designPaddingTop = designStyle.paddingTop ?? designStyle.padding ?? 0;
    const designPaddingBottom = designStyle.paddingBottom ?? designStyle.padding ?? 0;
    const safeAreaStyle = {
        paddingTop: designPaddingTop + (!ignoreTopInset && edges.includes('top') ? insets.top : 0),
        paddingBottom: designPaddingBottom + (edges.includes('bottom') ? insets.bottom : 0),
    };

    return (
        <View style={[styles.root, maxContentWidth ? { maxWidth: maxContentWidth } : null, style, safeAreaStyle]}>
            <StatusBar
                barStyle="dark-content"
                backgroundColor={translucentStatusBar ? 'transparent' : colors.background}
                translucent={translucentStatusBar}
            />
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
