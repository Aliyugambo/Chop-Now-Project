import React, { useState } from 'react';
import { ActivityIndicator, Image, Platform, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getApiErrorMessage } from '../api/client';
import { uploadImageAsset } from '../api/uploads';
import { AppText } from './AppText';
import { SecondaryButton } from './controls';
import { colors, radii, spacing } from '../constants/theme';

type ImageUploadFieldProps = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  uploadEndpoint?: string;
};

export function ImageUploadField({
  label,
  value,
  onChange,
  uploadEndpoint,
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseImage = async () => {
    setError(null);
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError('Allow photo library access to choose an image.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        setError('No image was selected. Please try again.');
        return;
      }

      setUploading(true);
      const uploaded = await uploadImageAsset(asset, uploadEndpoint);
      onChange(uploaded.secureUrl);
    } catch (uploadError) {
      setError(getApiErrorMessage(uploadError, 'Image upload failed. Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <AppText weight="semibold">{label}</AppText>
      {value ? (
        <Image accessibilityLabel={`${label} preview`} resizeMode="cover" key={`preview-${value}`} source={{ uri: value }} style={styles.preview} />
      ) : (
        <View style={styles.placeholder}>
          <AppText color={colors.textSecondary} size="small">No image selected</AppText>
        </View>
      )}
      <SecondaryButton disabled={uploading} onPress={() => void chooseImage()}>
        {uploading ? (
          <View style={styles.buttonContent}>
            <ActivityIndicator color={colors.primary} />
            <AppText color={colors.primary} weight="semibold">Uploading image...</AppText>
          </View>
        ) : value ? 'Choose a different image' : 'Choose and upload image'}
      </SecondaryButton>
      {error ? <AppText accessibilityRole="alert" color={colors.error} size="small">{error}</AppText> : null}
      <AppText color={colors.textSecondary} size="caption">JPEG, PNG, or WebP; maximum 5 MB.</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  placeholder: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
