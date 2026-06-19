import { create } from 'zustand';
import type { Person, FaceDescriptor } from '../db/types';
import {
  db,
  saveFaceDescriptors,
  getAllFaceDescriptors,
  upsertPerson,
  deletePerson,
  getAllPersons,
  updatePersonName,
  updatePhotoFaceIds,
} from '../db/database';
import {
  loadFaceModels,
  detectFacesInPhoto,
  clusterFaceDescriptors,
  euclidean,
  getFaceServiceStatus,
  onFaceServiceStatus,
  type FaceServiceStatus,
} from '../services/faceService';
import { useLibraryStore } from './useLibraryStore';

interface PeopleState {
  persons: Person[];
  faceStatus: FaceServiceStatus;
  scanTotal: number;
  scanProcessed: number;
  faceCrops: Record<string, string>; // personId → cropped face data URL

  initFaceDetection: () => Promise<void>;
  runFaceScan: () => Promise<void>;
  recluster: () => Promise<void>;
  renamePerson: (personId: string, name: string) => Promise<void>;
  removePerson: (personId: string) => Promise<void>;
  loadPersons: () => Promise<void>;
  setFaceCrop: (personId: string, dataUrl: string) => void;
}

function scheduleIdle(fn: () => void) {
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(fn, { timeout: 5000 });
  } else {
    setTimeout(fn, 0);
  }
}

export const usePeopleStore = create<PeopleState>((set, get) => ({
  persons: [],
  faceStatus: getFaceServiceStatus(),
  scanTotal: 0,
  scanProcessed: 0,
  faceCrops: {},

  initFaceDetection: async () => {
    onFaceServiceStatus(status => set({ faceStatus: status }));
    try {
      await loadFaceModels();
    } catch {
      // error already logged in faceService
    }
  },

  runFaceScan: async () => {
    // Only scan photos that have no face data yet
    const photos = await db.photos.filter(p => !p.isHidden && p.faceIds.length === 0).toArray();
    const withThumbs = photos.filter(p => p.thumbnailDataUrl);
    if (withThumbs.length === 0) return;

    set({ scanTotal: withThumbs.length, scanProcessed: 0 });

    const allNew: FaceDescriptor[] = [];

    for (const photo of withThumbs) {
      await new Promise<void>(resolve => scheduleIdle(async () => {
        try {
          const faces = await detectFacesInPhoto(photo.id, photo.thumbnailDataUrl!);
          if (faces.length > 0) {
            allNew.push(...faces);
          }
        } catch {
          // skip photo on error
        }
        set(s => ({ scanProcessed: s.scanProcessed + 1 }));
        resolve();
      }));
    }

    if (allNew.length > 0) {
      await saveFaceDescriptors(allNew);
      await get().recluster();
    }
  },

  recluster: async () => {
    const allDescriptors = await getAllFaceDescriptors();
    if (allDescriptors.length === 0) return;

    const clusters = clusterFaceDescriptors(allDescriptors);

    // Get existing persons — separate named from auto-generated
    const existing = await getAllPersons();
    const namedPersons = existing.filter(p => !p.name.startsWith('Pessoa '));

    // Delete all existing persons (they'll be rebuilt from fresh clusters)
    for (const p of existing) await deletePerson(p.id);

    // Create new Person entries from clusters
    const newPersons: Person[] = clusters.map((cluster, i) => ({
      id: crypto.randomUUID(),
      name: `Pessoa ${i + 1}`,
      descriptor: cluster.centroid,
      photoIds: cluster.photoIds,
      coverPhotoId: cluster.photoIds[0],
      createdAt: Date.now(),
    }));

    for (const person of newPersons) {
      await upsertPerson(person);
      // Update each photo's faceIds
      for (const photoId of person.photoIds) {
        const photo = await db.photos.get(photoId);
        if (photo) {
          const newFaceIds = [...new Set([...photo.faceIds, person.id])];
          await updatePhotoFaceIds(photoId, newFaceIds);
          useLibraryStore.getState().patchPhoto(photoId, { faceIds: newFaceIds });
        }
      }
    }

    // Restore manually set names by centroid similarity (not by ID — IDs change each recluster)
    for (const p of newPersons) {
      let bestDist = Infinity;
      let bestName: string | undefined;
      for (const named of namedPersons) {
        const dist = euclidean(p.descriptor, named.descriptor);
        if (dist < bestDist) { bestDist = dist; bestName = named.name; }
      }
      if (bestName && bestDist < 0.55) {
        await updatePersonName(p.id, bestName);
        p.name = bestName;
      }
    }

    set({ persons: newPersons });
  },

  loadPersons: async () => {
    const persons = await getAllPersons();
    set({ persons });
  },

  renamePerson: async (personId, name) => {
    await updatePersonName(personId, name);
    set(s => ({
      persons: s.persons.map(p => p.id === personId ? { ...p, name } : p),
    }));
  },

  removePerson: async (personId) => {
    await deletePerson(personId);
    set(s => ({ persons: s.persons.filter(p => p.id !== personId) }));
  },

  setFaceCrop: (personId, dataUrl) => {
    set(s => ({ faceCrops: { ...s.faceCrops, [personId]: dataUrl } }));
  },
}));
