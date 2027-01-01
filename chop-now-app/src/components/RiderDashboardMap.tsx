import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import MapView, {
  Marker,
  type Region,
} from 'react-native-maps';
import { io, type Socket } from 'socket.io-client';
import { Navigation, Truck } from 'lucide-react-native';
import * as storage from '../../src/storage/storage';
import { AppText } from './AppText';
import { colors, radii, spacing } from '../constants/theme';
import { getDeliveries, type Delivery } from '../api/rider';

const { height } = Dimensions.get('window');

type RiderDashboardMapProps = {
  onDeliveryPress: (deliveryId: string) => void;
};

const MARKER_COLORS: Record<string, string> = {
  ASSIGNED: '#F59E0B',
  ACCEPTED: '#3B82F6',
  ARRIVED_AT_RESTAURANT: '#8B5CF6',
  PICKED_UP: '#10B981',
  OUT_FOR_DELIVERY: '#EF4444',
  DELIVERED: '#6B7280',
  UNASSIGNED: '#6B7280',
};

export function RiderDashboardMap({ onDeliveryPress }: RiderDashboardMapProps) {
  const mapRef = useRef<React.ComponentRef<typeof MapView>>(null);
  const socketRef = useRef<Socket | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getDeliveries();
      const data = Array.isArray(result) ? result : (result as Delivery[]);
      setDeliveries(data);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialDeliveries() {
      try {
        const result = await getDeliveries();
        if (active) {
          setDeliveries(Array.isArray(result) ? result : (result as Delivery[]));
        }
      } catch (loadError) {
        if (active) setError((loadError as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitialDeliveries();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function startLocation() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (active) setError('Location permission is required for the rider map.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });
      if (active) {
        setRegion({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        });
      }
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (pos) => {
          if (!active) return;
          setRegion((prev) => ({
            ...prev,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            latitudeDelta: prev?.latitudeDelta ?? 0.015,
            longitudeDelta: prev?.longitudeDelta ?? 0.015,
          }));
          socketRef.current?.emit('delivery:location:update', {
            deliveryId: '',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
      );
      return () => {
        active = false;
        subscription?.remove();
      };
    }
    void startLocation();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let socket: Socket | null = null;
    async function connect() {
      const token = await storage.getItemAsync('chop-now-access-token');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '');
      if (!token || !apiUrl) return;
      socket = io(`${apiUrl}/orders`, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socketRef.current = socket;
      socket.on('delivery:assigned', () => {
        if (active) void loadDeliveries();
      });
      socket.on('delivery:status_changed', () => {
        if (active) void loadDeliveries();
      });
    }
    void connect();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [loadDeliveries]);

  const availableDeliveries = deliveries.filter((d) => d.status === 'UNASSIGNED');
  const myDeliveries = deliveries.filter((d) => d.status !== 'UNASSIGNED');

  const handleMarkerPress = (delivery: Delivery) => {
    onDeliveryPress(delivery.id);
  };

  if (loading) {
    return (
      <View style={styles.mapContainer}>
        <MapView style={styles.map} />
        <View style={styles.loadingOverlay}>
          <AppText size="h3" weight="semibold">Loading deliveries…</AppText>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.mapContainer}>
        <MapView style={styles.map} />
        <View style={styles.errorOverlay}>
          <AppText color={colors.error} weight="semibold">{error}</AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.mapContainer}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region ?? undefined}
        showsUserLocation
        showsMyLocationButton={true}
        showsCompass={false}
        showsScale={false}
        showsTraffic={false}
        showsBuildings={false}
        showsPointsOfInterests={false}
        customMapStyle={[
          { elementType: 'geometry', stylers: [{ color: '#f5f5f4' }] },
          { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f5f4' }] },
          { featureType: 'administrative.land_parcel', elementType: 'labels.text.fill', stylers: [{ color: '#bdbdbd' }] },
          { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
          { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
          { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e5e5e5' }] },
          { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
          { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
          { featureType: 'road.arterial', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
          { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#dadada' }] },
          { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
          { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
          { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#e5e5e5' }] },
          { featureType: 'transit.station', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9c9c9' }] },
          { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
        ]}
      >
        {/* Rider's own current location marker */}
        <Marker
          coordinate={{
            latitude: region?.latitude ?? 0,
            longitude: region?.longitude ?? 0,
          }}
          title="You are here"
          description="Rider"
        />

        {/* Available deliveries markers */}
        {availableDeliveries.map((delivery) => (
          <Marker
            key={delivery.id}
            coordinate={{
              latitude:
                delivery.order.addressSnapshot?.latitude ??
                delivery.order.restaurant.latitude ??
                0,
              longitude:
                delivery.order.addressSnapshot?.longitude ??
                delivery.order.restaurant.longitude ??
                0,
            }}
            title={`Order #${delivery.order.orderNumber}`}
            description="Available delivery"
            pinColor={MARKER_COLORS.UNASSIGNED}
            onPress={() => handleMarkerPress(delivery)}
          />
        ))}

        {/* My assigned deliveries markers */}
        {myDeliveries.map((delivery) => (
          <Marker
            key={delivery.id}
            coordinate={{
              latitude:
                delivery.order.addressSnapshot?.latitude ??
                delivery.order.restaurant.latitude ??
                0,
              longitude:
                delivery.order.addressSnapshot?.longitude ??
                delivery.order.restaurant.longitude ??
                0,
            }}
            title={`Order #${delivery.order.orderNumber}`}
            description={delivery.status.replace(/_/g, ' ')}
            pinColor={MARKER_COLORS[delivery.status] ?? MARKER_COLORS.UNASSIGNED}
            onPress={() => handleMarkerPress(delivery)}
          />
        ))}
      </MapView>

      {/* Bottom sheet preview */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.bottomSheet}
        style={styles.bottomSheetWrapper}
      >
        <View style={styles.bottomSheetHeader}>
          <AppText size="h1" weight="bold">Rider Map</AppText>
          <AppText size="caption" color={colors.textSecondary}>
            {availableDeliveries.length} available · {myDeliveries.length} assigned
          </AppText>
        </View>

        <View style={styles.quickActions}>
          <Pressable
            style={styles.actionButton}
            onPress={() => {
              // Toggle online/offline is handled on the Profile tab
            }}
          >
            <Truck color={colors.surface} size={22} />
            <AppText color={colors.surface} weight="semibold">
              Go Online
            </AppText>
          </Pressable>
          <Pressable style={styles.actionButton}>
            <Navigation color={colors.surface} size={22} />
            <AppText color={colors.surface} weight="semibold">Navigation</AppText>
          </Pressable>
        </View>

        {availableDeliveries.length > 0 ? (
          <View style={styles.availableSection}>
            <AppText size="h3" weight="semibold">Available nearby</AppText>
            {availableDeliveries.map((delivery) => (
              <Pressable
                key={delivery.id}
                onPress={() => handleMarkerPress(delivery)}
                style={styles.availableCard}
              >
                <AppText size="h3" weight="semibold">
                  #{delivery.order.orderNumber}
                </AppText>
                <AppText size="small" color={colors.textSecondary}>
                  {delivery.order.restaurant.name}
                </AppText>
                <AppText size="caption" color={colors.textSecondary}>
                  {delivery.order.addressSnapshot?.addressLine ??
                  delivery.order.restaurant.addressLine}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : null}

        {myDeliveries.length > 0 ? (
          <View style={styles.mySection}>
            <AppText size="h3" weight="semibold">My deliveries</AppText>
            {myDeliveries.map((delivery) => (
              <Pressable
                key={delivery.id}
                onPress={() => handleMarkerPress(delivery)}
                style={styles.availableCard}
              >
                <AppText size="h3" weight="semibold">
                  #{delivery.order.orderNumber}
                </AppText>
                <AppText size="small" color={colors.textSecondary}>
                  {delivery.order.restaurant.name}
                </AppText>
                <AppText size="caption" color={colors.textSecondary}>
                  {delivery.status.replace(/_/g, ' ')}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244, 246, 238, 0.9)',
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(244, 246, 238, 0.95)',
  },
  bottomSheetWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 10,
            shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.surface,
    maxHeight: height * 0.6,
  },
  bottomSheet: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.secondary,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
  },
  actionButtonActive: {
    backgroundColor: colors.success,
  },
  actionButtonInactive: {
    backgroundColor: colors.disabledBackground,
  },
  availableSection: {
    marginBottom: spacing.md,
  },
  mySection: {
    marginBottom: spacing.md,
  },
  availableCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.plumTint,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});
