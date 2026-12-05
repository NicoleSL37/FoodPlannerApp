import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
    FlatList,
    Platform,
  Alert,
} from 'react-native';
import { File } from 'expo-file-system';
import { Feather } from '@expo/vector-icons';
import { UserContext } from '../context/UserContext';
import { colors } from '../theme/colors';
import { categoryLabel } from '../data/categories';
import { MEAL_SLOTS } from '../data/mealSlots';
import { formatTimestamp } from '../utils/plan';
import { RecipeImage, Screen, ScreenHeader, StarRating } from '../components';
import { logger } from '../utils/logger';
import useColumns from '../hooks/useColumns';

const warnedPhotoRecords = new Set();

const badgeFor = (item) => {
  const slot = MEAL_SLOTS.find((x) => x.id === item.slotId);
  if (slot) return slot.title.charAt(0) + slot.title.slice(1).toLowerCase();
  return categoryLabel(item.category) || 'Receta';
};

const warnPhotoOnce = (item, reason) => {
  if (warnedPhotoRecords.has(item.id)) return;
  warnedPhotoRecords.add(item.id);
  logger.warn('historial', `No se pudo mostrar la foto del registro ${item.id}: ${reason}`);
};

const HistoryCard = React.memo(function HistoryCard({ item, onRemove }) {
  const handlePhotoError = useCallback((error) => {
    warnPhotoOnce(item, error ? 'falló la carga de la imagen' : 'archivo no disponible');
  }, [item]);

  useEffect(() => {
    if (!item.photoUri) return;
    try {
      if (!new File(item.photoUri).exists) warnPhotoOnce(item, 'el archivo ya no existe');
    } catch (error) {
      warnPhotoOnce(item, error.message || 'no se pudo revisar el archivo');
    }
  }, [item]);

  return (
    <View style={styles.historyCard}>
      <View style={styles.cardPhotoPlaceholder}>
        {item.photoUri ? <RecipeImage uri={item.photoUri} icon={item.image ? 'image' : 'coffee'} style={StyleSheet.absoluteFill} onError={handlePhotoError} /> : <View style={styles.noPhoto}>
          <View style={styles.cameraIconBox}><Feather name="camera" size={24} color={colors.text50} /></View>
          <Text style={styles.photoText}>Sin foto</Text>
        </View>}
        <View style={styles.completedTag}>
          <View style={styles.greenDot} />
          <Text style={styles.completedTagText}>Completado</Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.cardFooterTop}>
          <Text style={[styles.recipeTitle, { flex: 1 }]} numberOfLines={2}>{item.title}</Text>
          <View style={styles.cardActions}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{badgeFor(item)}</Text>
            </View>
            <TouchableOpacity onPress={() => onRemove(item)} accessibilityRole="button" accessibilityLabel={`Borrar ${item.title} del historial`}>
              <Feather name="trash-2" size={16} color={colors.text50} />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.cardFooterBottom}>
          <View style={styles.metaInfo}>
            <Feather name="clock" size={14} color={colors.primary} />
            <Text style={styles.metaText}>{formatTimestamp(item.createdAt)}</Text>
          </View>
          <View style={styles.metaInfo}>
            <Feather name={item.source === 'plan' ? 'check-circle' : 'coffee'} size={14} color={colors.primary} />
            <Text style={styles.metaTypeText}>{item.source === 'plan' ? 'Plan Semanal' : 'Cocina Libre'}</Text>
          </View>
        </View>
        {Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5 ? (
          <View style={styles.ratingRow}><StarRating value={item.rating} label="" readOnly size={15} /></View>
        ) : null}
      </View>
    </View>
  );
});

export default function HistoryScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('Plan Semanal');
  const columns = useColumns();

  // El historial vive en UserContext y se guarda en AsyncStorage (por usuario)
  const { history, removeHistory } = useContext(UserContext);

  const TAB_SOURCE = { 'Plan Semanal': 'plan', 'Cocina Libre': 'free' };
  const activeSource = TAB_SOURCE[activeTab];
  const visibleHistory = history.filter((item) => item.source === activeSource);
  const remainder = visibleHistory.length % columns;
  const listData = columns > 1 && remainder > 0
    ? [
      ...visibleHistory,
      ...Array.from({ length: columns - remainder }, (_, index) => ({
        id: `layout-spacer-${activeSource}-${index}`,
        isLayoutSpacer: true,
      })),
    ]
    : visibleHistory;

  const handleRemove = useCallback((item) => {
    Alert.alert('Borrar registro', `¿Borrar "${item.title}" de tu historial?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => removeHistory(item.id) },
    ]);
  }, [removeHistory]);

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <Screen edges={['top', 'bottom']}>

      <ScreenHeader title="Mi Historial" onBack={handleBack} />

      {/* Filtros: Chips 50% / 50% */}
      <View style={styles.filterWrapper}>
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterChip, activeTab === 'Plan Semanal' ? styles.activeChip : styles.inactiveChip]}
            onPress={() => setActiveTab('Plan Semanal')}
          >
            <Feather name="calendar" size={14} color={activeTab === 'Plan Semanal' ? colors.white : colors.text} />
            <Text style={[styles.filterChipText, activeTab === 'Plan Semanal' ? styles.activeChipText : styles.inactiveChipText]}>
              Plan Semanal
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, activeTab === 'Cocina Libre' ? styles.activeChip : styles.inactiveChip]}
            onPress={() => setActiveTab('Cocina Libre')}
          >
            <Feather name="coffee" size={14} color={activeTab === 'Cocina Libre' ? colors.white : colors.text} style={{ opacity: activeTab === 'Cocina Libre' ? 1 : 0.7 }} />
            <Text style={[styles.filterChipText, activeTab === 'Cocina Libre' ? styles.activeChipText : styles.inactiveChipText]}>
              Cocina Libre
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        key={`cols-${columns}`}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? styles.historyColumns : undefined}
        style={styles.list}
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (item.isLayoutSpacer
          ? <View style={styles.historyCardSpacer} />
          : <HistoryCard item={item} onRemove={handleRemove} />)}
        ListHeaderComponent={(
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Registros guardados</Text>
            <View style={styles.summaryBadge}><Text style={styles.summaryBadgeText}>{visibleHistory.length} recetas</Text></View>
          </View>
        )}
        ListEmptyComponent={(
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}><Feather name="camera-off" size={28} color={colors.text50} /></View>
            <Text style={styles.emptyTitle}>Sin preparaciones aún</Text>
            <Text style={styles.emptySubtitle}>Aún no tienes registros en esta categoría. ¡Cocina una receta y captura tu foto!</Text>
          </View>
        )}
        contentContainerStyle={[styles.listContent, columns > 1 && styles.wideListContent]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  historyColumns: { gap: 14, justifyContent: 'space-between' },
  wideListContent: { paddingHorizontal: 7 },
  filterWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  list: { flex: 1 },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(234, 230, 223, 0.6)',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(221, 216, 206, 0.5)',
    gap: 6,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  activeChip: {
    backgroundColor: colors.primaryText,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  inactiveChip: {
    backgroundColor: 'transparent',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeChipText: {
    color: colors.white,
  },
  inactiveChipText: {
    color: colors.text,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 16,
  },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.text70,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryBadge: {
    backgroundColor: colors.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  summaryBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.primaryText,
  },
  historyCard: {
    flex: 1,
    minHeight: 270,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.dark,
    position: 'relative',
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  historyCardSpacer: { flex: 1 },
  cardPhotoPlaceholder: {
    flex: 1,
    backgroundColor: colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  cameraIconBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  photoText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.4)',
  },
  completedTag: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(44, 44, 44, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  completedTagText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  cardFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    padding: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    gap: 6,
  },
  ratingRow: { marginTop: 8 },
  cardFooterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recipeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  categoryBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
    textTransform: 'uppercase',
  },
  cardFooterBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text70,
  },
  metaTypeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: colors.primaryText,
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.text60,
    textAlign: 'center',
    maxWidth: 220,
    lineHeight: 18,
  },
});
