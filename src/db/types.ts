export interface PhotoEdits {
  exposure: number;
  contrast: number;
  saturation: number;
  temperature: number;
  sharpness: number;
  brightness: number;
  crop?: { x: number; y: number; width: number; height: number };
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  filterName?: string;
  backgroundRemoved: boolean;
}

export interface Photo {
  id: string;
  filePath: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  takenAt: number;
  importedAt: number;
  mimeType: string;
  cameraMake?: string;
  cameraModel?: string;
  latitude?: number;
  longitude?: number;
  exif: Record<string, unknown>;
  embedding?: number[];
  faceIds: string[];
  edits?: PhotoEdits;
  autoTags: string[];
  userTags: string[];
  albumIds: string[];
  isFavorite: boolean;
  isHidden: boolean;
  thumbnailDataUrl?: string;
}

export interface Album {
  id: string;
  name: string;
  description?: string;
  coverId?: string;
  photoIds: string[];
  isSmartAlbum: boolean;
  smartRules?: SmartRule[];
  createdAt: number;
  updatedAt: number;
}

export type SmartRuleField = 'takenAt' | 'userTags' | 'autoTags' | 'cameraMake' | 'cameraModel' | 'isFavorite';
export type SmartRuleOp = 'contains' | 'equals' | 'before' | 'after' | 'is';

export interface SmartRule {
  field: SmartRuleField;
  op: SmartRuleOp;
  value: string | number | boolean;
}

export interface FaceDescriptor {
  id: string;
  photoId: string;
  descriptor: number[];
  box: { x: number; y: number; width: number; height: number };
}

export interface Person {
  id: string;
  name: string;
  descriptor: number[];
  photoIds: string[];
  coverPhotoId?: string;
  createdAt: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export type SortField = 'takenAt' | 'importedAt' | 'fileName' | 'sizeBytes';
export type SortDir = 'asc' | 'desc';
export type ViewMode = 'grid' | 'list';

export interface LibraryFilter {
  startDate?: number;
  endDate?: number;
  tags?: string[];
  albumId?: string;
  personId?: string;
  favoritesOnly?: boolean;
  cameraModel?: string;
  searchQuery?: string;
  smartRules?: SmartRule[];
}
