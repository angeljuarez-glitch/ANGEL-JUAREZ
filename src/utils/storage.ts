
import { Project } from '../types';

const DB_NAME = 'LuxeSpecsDB';
const STORE_NAME = 'projects';
const DB_VERSION = 1;
const LOCAL_STORAGE_KEY = 'luxe_specs_projects';

// Declare global API for TypeScript
declare global {
  interface Window {
    showSaveFilePicker?: (options?: any) => Promise<any>;
  }
}

// --- IndexedDB Helpers ---

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = (event) => {
      console.error("IndexedDB error:", request.error);
      reject(request.error);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };
  });
};

const migrateFromLocalStorage = async (db: IDBDatabase) => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      console.log("Migrating data from LocalStorage to IndexedDB...");
      const projects: Project[] = JSON.parse(stored);
      
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      for (const p of projects) {
        store.put(p);
      }
      
      return new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => {
          // Only clear local storage if migration was successful
          localStorage.removeItem(LOCAL_STORAGE_KEY);
          console.log("Migration complete. LocalStorage cleared.");
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      });
    }
  } catch (e) {
    console.warn("Migration failed or no data to migrate", e);
  }
};

// --- Exported API ---

export const getProjects = async (): Promise<Project[]> => {
  const db = await openDB();
  
  // Attempt migration on every get (idempotent because LS is cleared)
  await migrateFromLocalStorage(db);

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const fullProjects = request.result || [];
      // OPTIMIZATION: Return lightweight versions (strip heavy images/pdfs) for the project list
      // This prevents Out of Memory errors when loading the Welcome screen
      const lightProjects = fullProjects.map((p: Project) => ({
        ...p,
        items: p.items.map(i => ({
            ...i,
            images: [], // Strip item images from list view
            pdfAttachments: [], // Strip PDFs from list view
            upholstery: i.upholstery?.map(u => ({ ...u, image: '' })) // Strip upholstery images
        }))
      }));
      resolve(lightProjects);
    };
    request.onerror = () => reject(request.error);
  });
};

export const saveProject = async (project: Project): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(project);

    request.onsuccess = () => resolve();
    request.onerror = () => {
       // Check for quota error specifically
       if (request.error && (request.error.name === 'QuotaExceededError' || request.error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
         reject(new Error("Disk Storage Limit Reached. Please delete old projects or remove large images to free up space."));
       } else {
         reject(request.error);
       }
    };
  });
};

export const deleteProject = async (id: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const getProjectById = async (id: string): Promise<Project | undefined> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// --- Utilities ---

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        // Optimized Resize logic: Max 800px width/height (reduced from 1024)
        const MAX_SIZE = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Compress to JPEG 0.6 quality (reduced from 0.7) to save significant space
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const exportProjectToFile = (project: Project) => {
  const jsonString = JSON.stringify(project, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  // Sanitize filename
  const safeName = project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  link.download = `${safeName}_data.json`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// File System Access API Support
export const saveToDisk = async (project: Project, existingHandle?: any): Promise<any> => {
  // 1. Try Native File System Access API (Allows Folder Selection)
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      let handle = existingHandle;
      
      // Open picker if no handle provided (Save) OR if explicitly null (Save As)
      if (!handle) {
        const safeName = project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        handle = await window.showSaveFilePicker({
          suggestedName: `${safeName}_data.json`,
          types: [{
            description: 'LuxeSpecs Project File',
            accept: { 'application/json': ['.json'] },
          }],
        });
      }
      
      const writable = await handle.createWritable();
      await writable.write(JSON.stringify(project, null, 2));
      await writable.close();
      
      return handle; // Return handle to be stored in context
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // User cancelled the picker - do nothing, return undefined or existing handle
        return existingHandle; 
      }
      console.warn("File System Access API failed or restricted. Falling back to download.", err);
    }
  } 
  
  // 2. Fallback: Standard Download
  exportProjectToFile(project);
  return null;
};
