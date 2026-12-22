import React from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const HERO_IMAGE_RATIO = 1280 / 622;
const HERO_HEIGHT_RATIO = 403 / 622;

export function AuthHero() {
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.hero, { height: width * HERO_HEIGHT_RATIO }]}>
      <Image
        accessibilityLabel="Chop Now delivery rider with hot meals at your door"
        accessibilityIgnoresInvertColors
        source={require('../../assets/login-reference.jpg')}
        resizeMode="stretch"
        style={[styles.heroImage, { width, height: width * HERO_IMAGE_RATIO }]}
      />
      <LinearGradient
        colors={['#477812', '#528D12', '#68A91D']}
        end={{ x: 1, y: 0.3 }}
        pointerEvents="none"
        start={{ x: 0, y: 0.5 }}
        style={[
          styles.brandPatch,
          {
            left: width * (28 / 622),
            top: width * (57 / 622),
            width: width * (260 / 622),
            height: width * (46 / 622),
          },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            color: '#FFFFFF',
            fontSize: width * (34 / 622),
            fontWeight: '700',
            includeFontPadding: false,
            textAlign: 'center',
            width: '100%',
          }}
        >
          Chop Now
        </Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    overflow: 'hidden',
    borderBottomLeftRadius: 38,
    borderBottomRightRadius: 38,
    backgroundColor: '#315519',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  brandPatch: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
