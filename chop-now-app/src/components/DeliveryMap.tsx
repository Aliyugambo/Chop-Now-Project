import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import { io, type Socket } from 'socket.io-client';
import { Navigation } from 'lucide-react-native';
import { getDirections, type Coordinate, type Directions } from '../api/directions';
import * as storage from '../storage/storage';
import { AppText } from './AppText';
import { colors, radii, spacing } from '../constants/theme';

type DeliveryMapProps = {
  deliveryId: string;
  destination: Coordinate | null;
  destinationAddress: string;
  destinationLabel: string;
};

export function DeliveryMap({
  deliveryId,
  destination,
  destinationAddress,
  destinationLabel,
}: DeliveryMapProps) {
  const mapRef = useRef<React.ComponentRef<typeof MapView>>(null);
  const socketRef = useRef<Socket | null>(null);
  const lastRouteRequestRef = useRef(0);
  const [currentLocation, setCurrentLocation] = useState<Coordinate | null>(null);
  const [geocodedDestination, setGeocodedDestination] = useState<Coordinate | null>(null);
  const [directions, setDirections] = useState<Directions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resolvedDestination = destination ?? geocodedDestination;

  useEffect(() => {
    let active = true;
    async function resolveDestination() {
      if (destination || !destinationAddress.trim()) return;
      try {
        const result = await Location.geocodeAsync(destinationAddress);
        if (active && result[0]) {
          setGeocodedDestination({
            latitude: result[0].latitude,
            longitude: result[0].longitude,
          });
        }
      } catch {
        if (active) setError('The destination address could not be located.');
      }
    }
    void resolveDestination();
    return () => { active = false; };
  }, [destination, destinationAddress]);

  useEffect(() => {
    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    async function startTracking() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (active) setError('Location permission is required for live navigation.');
        return;
      }
      const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (active) {
        setCurrentLocation({
          latitude: initial.coords.latitude,
          longitude: initial.coords.longitude,
        });
      }
      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (position) => {
          if (!active) return;
          const coordinate = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setCurrentLocation(coordinate);
          socketRef.current?.emit('delivery:location:update', {
            deliveryId,
            lat: coordinate.latitude,
            lng: coordinate.longitude,
          });
        },
      );
    }
    void startTracking();
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [deliveryId]);

  useEffect(() => {
    let active = true;
    async function connect() {
      const token = await storage.getItemAsync('chop-now-access-token');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '');
      if (!token || !apiUrl) return;
      const socket = io(`${apiUrl}/tracking`, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socketRef.current = socket;
      socket.on('connect_error', () => {
        if (active) setError('Live location connection failed.');
      });
    }
    void connect();
    return () => {
      active = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!currentLocation || !resolvedDestination) return;
    const now = Date.now();
    if (now - lastRouteRequestRef.current < 10000) return;
    lastRouteRequestRef.current = now;
    let active = true;
    async function loadDirections() {
      try {
        const result = await getDirections(currentLocation!, resolvedDestination!);
        if (active) {
          setDirections(result);
          setError(null);
        }
      } catch (directionsError) {
        if (active) {
          setError(directionsError instanceof Error ? directionsError.message : 'Directions unavailable.');
        }
      }
    }
    void loadDirections();
    return () => { active = false; };
  }, [currentLocation, resolvedDestination]);

  useEffect(() => {
    if (!currentLocation || !resolvedDestination) return;
    mapRef.current?.fitToCoordinates(
      [currentLocation, resolvedDestination],
      {
        edgePadding: { top: 70, right: 70, bottom: 70, left: 70 },
        animated: true,
      },
    );
  }, [currentLocation, resolvedDestination]);

  const initialRegion: Region | undefined = currentLocation
    ? { ...currentLocation, latitudeDelta: 0.03, longitudeDelta: 0.03 }
    : undefined;

  const openExternalNavigation = () => {
    if (!resolvedDestination) return;
    const destinationValue = `${resolvedDestination.latitude},${resolvedDestination.longitude}`;
    const originValue = currentLocation
      ? `${currentLocation.latitude},${currentLocation.longitude}`
      : '';
    void Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&origin=${originValue}&destination=${destinationValue}&travelmode=driving`,
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        followsUserLocation
      >
        {resolvedDestination ? (
          <Marker coordinate={resolvedDestination} title={destinationLabel} />
        ) : null}
        {directions?.points.length ? (
          <Polyline coordinates={directions.points} strokeColor={colors.primary} strokeWidth={6} />
        ) : null}
      </MapView>
      <View style={styles.overlay}>
        <View style={styles.routeCopy}>
          <AppText color={colors.textSecondary} size="caption">Navigating to</AppText>
          <AppText weight="semibold">{destinationLabel}</AppText>
          {directions ? (
            <AppText color={colors.primary} size="small">
              {directions.duration} · {directions.distance}
            </AppText>
          ) : null}
        </View>
        <Pressable
          disabled={!resolvedDestination}
          onPress={openExternalNavigation}
          style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
        >
          <Navigation color={colors.surface} size={20} />
          <AppText color={colors.surface} weight="semibold">Navigate</AppText>
        </Pressable>
      </View>
      {error ? <AppText color={colors.error} size="small">{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  map: { height: 360, borderRadius: radii.lg, overflow: 'hidden' },
  overlay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeCopy: { flex: 1 },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  pressed: { opacity: 0.85 },
});
