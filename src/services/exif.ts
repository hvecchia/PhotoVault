import exifr from 'exifr';

export interface ExifResult {
  takenAt?: number;
  cameraMake?: string;
  cameraModel?: string;
  latitude?: number;
  longitude?: number;
  raw: Record<string, unknown>;
}

export async function readExif(file: File): Promise<ExifResult> {
  try {
    const data = await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: true,
      icc: false,
      iptc: false,
    });

    if (!data) return { raw: {} };

    const takenAt = data.DateTimeOriginal
      ? new Date(data.DateTimeOriginal).getTime()
      : data.DateTime
      ? new Date(data.DateTime).getTime()
      : undefined;

    return {
      takenAt: takenAt && !isNaN(takenAt) ? takenAt : undefined,
      cameraMake: data.Make?.toString().trim(),
      cameraModel: data.Model?.toString().trim(),
      latitude: data.latitude,
      longitude: data.longitude,
      raw: data,
    };
  } catch {
    return { raw: {} };
  }
}
