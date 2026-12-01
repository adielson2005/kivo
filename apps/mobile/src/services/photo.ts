/**
 * Escolher a foto do perfil na galeria (sem câmera) e prepará-la ainda no aparelho. Só PNG ou
 * JPEG de até 2 MB (domain/profileEdit: photoFileError). Depois, corte quadrado no centro,
 * 384 × 384 px, JPEG. Assim sai uma imagem pequena (~30 KB) — e o
 * servidor ainda refaz a foto e tira os metadados (services/api/src/kivo_api/avatar.py).
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { photoFileError } from '@/domain/profileEdit';

const SIZE = 384;

export type PickedPhoto = { ok: true; image: string } | { ok: false; canceled: true } | { ok: false; canceled: false; message: string };

export async function pickProfilePhoto(): Promise<PickedPhoto> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
      exif: false,
    });
    if (result.canceled || !result.assets?.length) return { ok: false, canceled: true };
    const asset = result.assets[0];
    // No navegador, o tamanho e o tipo vêm do próprio arquivo.
    const error = photoFileError({
      mimeType: asset.mimeType ?? asset.file?.type,
      fileName: asset.fileName ?? asset.file?.name,
      uri: asset.uri,
      fileSize: asset.fileSize ?? asset.file?.size,
    });
    if (error) return { ok: false, canceled: false, message: error };
    const original = await ImageManipulator.manipulate(asset.uri, { maxWidth: 2048, maxHeight: 2048 }).renderAsync();
    const side = Math.min(original.width, original.height);
    const square = ImageManipulator.manipulate(original)
      .crop({ originX: Math.floor((original.width - side) / 2), originY: Math.floor((original.height - side) / 2), width: side, height: side })
      .resize({ width: SIZE, height: SIZE });
    const saved = await (await square.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
    if (!saved.base64) return { ok: false, canceled: false, message: 'Não deu para usar essa foto. Escolha outra.' };
    return { ok: true, image: `data:image/jpeg;base64,${saved.base64}` };
  } catch {
    return { ok: false, canceled: false, message: 'Não deu para abrir essa foto. Escolha outra.' };
  }
}
