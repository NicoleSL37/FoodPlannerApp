import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme/colors';

export default function StarRating({ value = null, onChange, label = 'Valoración personal', readOnly = false, size = 22 }) {
    return (
        <View style={styles.container}>
            {label ? <Text style={styles.label}>{label}</Text> : null}
            <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((star) => {
                    const active = Number.isInteger(value) && value >= star;
                    return (
                        <TouchableOpacity key={star} disabled={readOnly || !onChange}
                            onPress={() => onChange(star)} accessibilityRole="button"
                            accessibilityLabel={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                            accessibilityState={{ selected: active }}>
                            <Feather name="star" size={size} color={active ? colors.accent : colors.text40}
                                fill={active ? colors.accent : 'transparent'} />
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { gap: 6 },
    label: { fontSize: 13, fontWeight: '700', color: colors.text },
    stars: { flexDirection: 'row', gap: 8 },
});
