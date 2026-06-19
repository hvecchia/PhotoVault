import Dexie, { type Table } from 'dexie';
import type { Photo, Album, Person, Tag, LibraryFilter, FaceDescriptor, SmartRule } from './types';

export class PhotoVaultDB extends Dexie {
  photos!: Table<Photo>;
  albums!: Table<Album>;
  persons!: Table<Person>;
  tags!: Table<Tag>;
  faceDescriptors!: Table<FaceDescriptor>;

  constructor() {
    super('photovault');
    this.version(1).stores({
      photos: 'id, takenAt, importedAt, fileName, sizeBytes, isFavorite, isHidden, cameraMake, *userTags, *autoTags, *albumIds, *faceIds',
      albums: 'id, name, createdAt, updatedAt',
      persons: 'id, name, createdAt',
      tags: 'id, name, createdAt',
    });
    this.version(2).stores({
      faceDescriptors: 'id, photoId',
    });
  }
}

export const db = new PhotoVaultDB();

export async function getPhotos(filter?: LibraryFilter): Promise<Photo[]> {
  let photos: Photo[];

  if (filter?.favoritesOnly) {
    photos = await db.photos.filter(p => !p.isHidden && p.isFavorite).toArray();
  } else if (filter?.albumId) {
    const album = await db.albums.get(filter.albumId);
    if (album?.isSmartAlbum && album.smartRules?.length) {
      photos = await db.photos.filter(p => !p.isHidden).toArray();
      photos = photos.filter(p => album.smartRules!.every(r => evaluateSmartRule(r, p)));
    } else {
      photos = await db.photos.filter(p => !p.isHidden && p.albumIds.includes(filter.albumId!)).toArray();
    }
  } else if (filter?.personId) {
    photos = await db.photos.filter(p => !p.isHidden && p.faceIds.includes(filter.personId!)).toArray();
  } else if (filter?.tags?.length) {
    photos = await db.photos.filter(p => !p.isHidden && filter.tags!.some(t => p.userTags.includes(t) || p.autoTags.includes(t))).toArray();
  } else {
    photos = await db.photos.filter(p => !p.isHidden).toArray();
  }

  if (filter?.startDate) photos = photos.filter(p => p.takenAt >= filter.startDate!);
  if (filter?.endDate) photos = photos.filter(p => p.takenAt <= filter.endDate!);
  if (filter?.cameraModel) photos = photos.filter(p => p.cameraModel === filter.cameraModel);
  if (filter?.searchQuery) {
    const q = filter.searchQuery.toLowerCase();
    photos = photos.filter(p =>
      p.fileName.toLowerCase().includes(q) ||
      p.userTags.some(t => t.toLowerCase().includes(q)) ||
      p.autoTags.some(t => t.toLowerCase().includes(q)) ||
      (p.cameraModel?.toLowerCase().includes(q) ?? false) ||
      (p.cameraMake?.toLowerCase().includes(q) ?? false)
    );
  }

  // Smart album rule evaluation
  if (filter?.smartRules?.length) {
    photos = photos.filter(p => filter.smartRules!.every(r => evaluateSmartRule(r, p)));
  }

  return photos.sort((a, b) => b.takenAt - a.takenAt);
}

function evaluateSmartRule(rule: SmartRule, photo: Photo): boolean {
  const { field, op, value } = rule;
  if (field === 'takenAt') {
    if (op === 'after') return photo.takenAt >= (value as number);
    if (op === 'before') return photo.takenAt <= (value as number);
  }
  if (field === 'userTags' || field === 'autoTags') {
    const tags = [...photo.userTags, ...photo.autoTags];
    if (op === 'contains') return tags.some(t => t.toLowerCase() === (value as string).toLowerCase());
  }
  if (field === 'cameraMake' || field === 'cameraModel') {
    return (photo as unknown as Record<string, unknown>)[field] === value;
  }
  if (field === 'isFavorite') {
    return photo.isFavorite === value;
  }
  return true;
}

export async function upsertPhoto(photo: Photo): Promise<void> {
  await db.photos.put(photo);
}

export async function updatePhotoTags(id: string, userTags: string[]): Promise<void> {
  await db.photos.update(id, { userTags });
}

export async function updateAutoTags(id: string, autoTags: string[]): Promise<void> {
  await db.photos.update(id, { autoTags });
}

export async function toggleFavorite(id: string): Promise<void> {
  const photo = await db.photos.get(id);
  if (photo) await db.photos.update(id, { isFavorite: !photo.isFavorite });
}

export async function savePhotoEdits(id: string, edits: Photo['edits']): Promise<void> {
  await db.photos.update(id, { edits });
}

export async function createAlbum(name: string, description?: string): Promise<Album> {
  const album: Album = {
    id: crypto.randomUUID(),
    name,
    description,
    photoIds: [],
    isSmartAlbum: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.albums.add(album);
  return album;
}

export async function addPhotosToAlbum(albumId: string, photoIds: string[]): Promise<void> {
  await db.transaction('rw', db.albums, db.photos, async () => {
    const album = await db.albums.get(albumId);
    if (!album) return;
    const newIds = [...new Set([...album.photoIds, ...photoIds])];
    await db.albums.update(albumId, { photoIds: newIds, updatedAt: Date.now() });
    for (const pid of photoIds) {
      const photo = await db.photos.get(pid);
      if (photo && !photo.albumIds.includes(albumId)) {
        await db.photos.update(pid, { albumIds: [...photo.albumIds, albumId] });
      }
    }
  });
}

export async function removePhotosFromAlbum(albumId: string, photoIds: string[]): Promise<void> {
  await db.transaction('rw', db.albums, db.photos, async () => {
    const album = await db.albums.get(albumId);
    if (!album) return;
    const newIds = album.photoIds.filter(id => !photoIds.includes(id));
    await db.albums.update(albumId, { photoIds: newIds, updatedAt: Date.now() });
    for (const pid of photoIds) {
      const photo = await db.photos.get(pid);
      if (photo) {
        await db.photos.update(pid, { albumIds: photo.albumIds.filter(id => id !== albumId) });
      }
    }
  });
}

export async function deleteAlbum(albumId: string): Promise<void> {
  await db.transaction('rw', db.albums, db.photos, async () => {
    const album = await db.albums.get(albumId);
    if (!album) return;
    for (const pid of album.photoIds) {
      const photo = await db.photos.get(pid);
      if (photo) {
        await db.photos.update(pid, { albumIds: photo.albumIds.filter(id => id !== albumId) });
      }
    }
    await db.albums.delete(albumId);
  });
}

export async function deletePhotos(photoIds: string[]): Promise<void> {
  await db.transaction('rw', db.photos, db.albums, db.faceDescriptors, async () => {
    // Remove from every album that references them
    const affectedAlbums = await db.albums
      .filter(a => a.photoIds.some(id => photoIds.includes(id)))
      .toArray();
    for (const album of affectedAlbums) {
      await db.albums.update(album.id, {
        photoIds: album.photoIds.filter(id => !photoIds.includes(id)),
        updatedAt: Date.now(),
      });
    }
    // Delete face descriptors
    await db.faceDescriptors.where('photoId').anyOf(photoIds).delete();
    // Delete the photo records
    await db.photos.bulkDelete(photoIds);
  });
}

export async function createSmartAlbum(name: string, rules: SmartRule[]): Promise<Album> {
  const album: Album = {
    id: crypto.randomUUID(),
    name,
    photoIds: [],
    isSmartAlbum: true,
    smartRules: rules,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.albums.add(album);
  return album;
}

export async function saveFaceDescriptors(descriptors: FaceDescriptor[]): Promise<void> {
  await db.faceDescriptors.bulkPut(descriptors);
}

export async function getAllFaceDescriptors(): Promise<FaceDescriptor[]> {
  return db.faceDescriptors.toArray();
}

export async function getFaceDescriptorsForPhoto(photoId: string): Promise<FaceDescriptor[]> {
  return db.faceDescriptors.where('photoId').equals(photoId).toArray();
}

export async function upsertPerson(person: Person): Promise<void> {
  await db.persons.put(person);
}

export async function deletePerson(id: string): Promise<void> {
  await db.persons.delete(id);
}

export async function getAllPersons(): Promise<Person[]> {
  return db.persons.orderBy('createdAt').toArray();
}

export async function updatePersonName(id: string, name: string): Promise<void> {
  await db.persons.update(id, { name });
}

export async function updatePhotoFaceIds(id: string, faceIds: string[]): Promise<void> {
  await db.photos.update(id, { faceIds });
}

export async function getAllTags(): Promise<{ name: string; count: number }[]> {
  const photos = await db.photos.filter(p => !p.isHidden).toArray();
  const counts = new Map<string, number>();
  for (const photo of photos) {
    for (const tag of [...photo.userTags, ...photo.autoTags]) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}
