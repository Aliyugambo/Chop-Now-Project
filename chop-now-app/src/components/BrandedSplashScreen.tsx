import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../constants/theme';

export function BrandedSplashScreen() {
  return (
    <View accessibilityLabel="Chop Now loading" style={styles.screen}>
      <StatusBar hidden />
      <ImageBackground
        accessibilityLabel="Chop Now delivery rider splash screen"
        resizeMode="cover"
        source={require('../../assets/chop-now-splash.jpg')}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  image: { flex: 1 },
});
