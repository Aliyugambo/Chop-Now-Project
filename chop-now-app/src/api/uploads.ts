import { apiClient } from './client';
import { unwrapResponse } from './response';
import { Platform } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';

type NativeImageFile = { uri: string; name: string; type: string };
type NativeFormData = FormData & { append(name: string, value: NativeImageFile): void };

export type UploadedImage = {
  secureUrl: string;
  publicId: string;
  format: string;
  width: number;
  height: number;
};

export async function uploadImage(formData: FormData, endpoint = '/uploads/images') {
  const { data } = await apiClient.post<
    UploadedImage | { success: boolean; message: string; data: UploadedImage }
  >(endpoint, formData);
  return unwrapResponse(data);
}

export async function uploadImageAsset(
  asset: ImagePickerAsset,
  endpoint = '/uploads/images',
) {
  const formData = new FormData();
  const filename = asset.fileName || `image-${Date.now()}.jpg`;
  const mimeType = asset.mimeType || 'image/jpeg';

  if (Platform.OS === 'web') {
    let file: Blob;
    if (asset.file) {
      file = asset.file;
    } else {
      const response = await fetch(asset.uri);
      if (!response.ok) {
        throw new Error('The selected image could not be read by the browser.');
      }
      file = await response.blob();
    }
    formData.append('image', file, filename);
  } else {
    (formData as NativeFormData).append('image', {
      uri: asset.uri,
      name: filename,
      type: mimeType,
    });
  }

  return uploadImage(formData, endpoint);
}
