
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Project, Item, CATEGORIES } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { getProjects as getDBProjects, saveProject as saveDBProject, deleteProject as deleteDBProject, getProjectById } from '../utils/storage';

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  loadProject: (id: string) => Promise<boolean>;
  createNewProject: (data: Partial<Project>) => Promise<string>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  importProject: (projectData: Project) => Promise<string>;
  addItem: (categoryId: string) => Item;
  updateItem: (item: Item) => void;
  deleteItem: (itemId: string) => void;
  addSubArea: (areaName: string) => void;
  removeSubArea: (areaName: string) => void;
  getNextCode: (categoryId: string) => string;
  duplicateItem: (originalItemId: string, targetSubArea: string, newCode: string) => Promise<string>;
  saveProjectFile: () => Promise<void>;
  saveProjectAsFile: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

// Helper to strip heavy data for list view
const makeLightweight = (p: Project): Project => ({
    ...p,
    items: p.items.map(i => ({ 
        ...i, 
        images: [], 
        pdfAttachments: [],
        upholstery: i.upholstery?.map(u => ({ ...u, image: '' }))
    }))
});

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Load initial projects from IndexedDB (Lightweight versions)
  useEffect(() => {
    const init = async () => {
      try {
        const local = await getDBProjects();
        setProjects(local.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
      } catch (e) {
        console.error("Failed to load projects", e);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  // Updated: Always fetch fresh full data from DB to ensure we have images/pdfs
  const loadProject = useCallback(async (id: string): Promise<boolean> => {
    setIsLoading(true);
    try {
        // We explicitly fetch from DB because 'projects' state only has lightweight data
        const fullProject = await getProjectById(id);
        if (fullProject) {
            setCurrentProject(fullProject);
            return true;
        }
    } catch (e) {
        console.error("Error loading project", e);
    } finally {
        setIsLoading(false);
    }
    return false;
  }, []);

  const createNewProject = async (data: Partial<Project>): Promise<string> => {
    const newId = uuidv4();
    const timestamp = new Date().toISOString();
    
    const newProject: Project = {
      id: newId,
      name: data.name || 'Untitled Project',
      location: data.location || '',
      area: data.area || '',
      slogan: data.slogan || '',
      logo: data.logo || '',
      authorFirstName: data.authorFirstName || '',
      authorLastName: data.authorLastName || '',
      createdAt: timestamp,
      updatedAt: timestamp,
      items: [],
      subAreas: [],
      settings: {
        language: 'EN',
        units: 'Metric'
      },
      ...data
    };

    await saveDBProject(newProject);
    setProjects(prev => [makeLightweight(newProject), ...prev]);
    setCurrentProject(newProject);
    return newId;
  };

  const updateProject = async (updated: Project) => {
    const timestamped = {
        ...updated,
        updatedAt: new Date().toISOString()
    };
    
    // Update active project with FULL data
    setCurrentProject(timestamped);
    
    // Update list with LIGHTWEIGHT data
    setProjects(prev => prev.map(p => p.id === updated.id ? makeLightweight(timestamped) : p).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
    
    // Async Save
    try {
        await saveDBProject(timestamped);
    } catch (e: any) {
        alert(e.message || "Failed to save project. Storage limit may be reached.");
    }
  };

  const deleteProject = async (id: string) => {
    try {
        await deleteDBProject(id);
        setProjects(prev => prev.filter(p => p.id !== id));
        if (currentProject?.id === id) setCurrentProject(null);
    } catch (e) {
        console.error("Failed to delete project", e);
    }
  };

  const importProject = async (projectData: Project): Promise<string> => {
      const newId = uuidv4();
      const imported: Project = {
          ...projectData,
          id: newId,
          name: `${projectData.name} (Imported)`,
          updatedAt: new Date().toISOString()
      };
      
      await saveDBProject(imported);
      setProjects(prev => [makeLightweight(imported), ...prev].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
      setCurrentProject(imported);
      return newId;
  };

  // --- ITEM LOGIC WRAPPERS ---
  const addItem = (categoryId: string): Item => {
    if (!currentProject) throw new Error("No active project");
    
    const code = getNextCode(categoryId);

    const newItem: Item = {
      id: uuidv4(),
      categoryId,
      code,
      name: 'New Item',
      description: '',
      quantity: 1,
      unit: 'pc',
      images: [],
      subArea: '',
      status: 'Pending',
      type: 'Custom',
      updatedAt: new Date().toISOString(),
      updatedBy: 'Local User'
    };

    const updatedProject = {
      ...currentProject,
      items: [...currentProject.items, newItem],
      updatedAt: new Date().toISOString()
    };
    
    updateProject(updatedProject);
    return newItem;
  };

  const updateItem = (item: Item) => {
    if (!currentProject) return;
    
    const newItems = currentProject.items.map(i => i.id === item.id ? {
      ...item, 
      updatedAt: new Date().toISOString(),
      updatedBy: 'Local User'
    } : i);

    const updatedProject = {
      ...currentProject,
      items: newItems,
      updatedAt: new Date().toISOString()
    };
    updateProject(updatedProject);
  };

  const deleteItem = (itemId: string) => {
    if (!currentProject) return;
    const updatedProject = {
      ...currentProject,
      items: currentProject.items.filter(i => i.id !== itemId),
      updatedAt: new Date().toISOString()
    };
    updateProject(updatedProject);
  };

  const addSubArea = (areaName: string) => {
    if (!currentProject) return;
    if (currentProject.subAreas.includes(areaName)) return;
    
    const updatedProject = {
      ...currentProject,
      subAreas: [...currentProject.subAreas, areaName],
      updatedAt: new Date().toISOString()
    };
    updateProject(updatedProject);
  };

  const removeSubArea = (areaName: string) => {
    if (!currentProject) return;
    const updatedProject = {
      ...currentProject,
      subAreas: currentProject.subAreas.filter(a => a !== areaName),
      updatedAt: new Date().toISOString()
    };
    updateProject(updatedProject);
  };

  const getNextCode = (categoryId: string): string => {
    if (!currentProject) return '';
    const category = CATEGORIES.find(c => c.id === categoryId);
    if (!category) return '';

    const existingInCategory = currentProject.items.filter(i => i.categoryId === categoryId);
    let maxNum = 0;
    existingInCategory.forEach(item => {
       const parts = item.code.split(/[–-]/); 
       if (parts.length >= 2 && parts[0] === category.code) {
         const num = parseInt(parts[1], 10);
         if (!isNaN(num) && num > maxNum) maxNum = num;
       }
    });
    const nextNum = maxNum + 1;
    return `${category.code}–${nextNum.toString().padStart(4, '0')}`;
  };

  const duplicateItem = async (originalItemId: string, targetSubArea: string, newCode: string): Promise<string> => {
    if (!currentProject) throw new Error("No active project");
    const originalItem = currentProject.items.find(i => i.id === originalItemId);
    if (!originalItem) throw new Error("Original item not found");

    const newItem: Item = {
      ...originalItem,
      id: uuidv4(),
      code: newCode,
      subArea: targetSubArea,
      name: `${originalItem.name} (Copy)`,
      status: 'Pending',
      updatedAt: new Date().toISOString(),
      updatedBy: 'Local User'
    };

    const updatedProject = {
      ...currentProject,
      items: [...currentProject.items, newItem],
      updatedAt: new Date().toISOString()
    };

    await updateProject(updatedProject);
    return newItem.id;
  };

  // --- FILE EXPORT ---
  const saveProjectFile = async () => {
    if (!currentProject) return;
    const jsonString = JSON.stringify(currentProject, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = currentProject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.download = `${safeName}_data.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const saveProjectAsFile = async () => {
      await saveProjectFile();
  };

  return (
    <ProjectContext.Provider value={{ 
      projects, 
      currentProject, 
      isLoading,
      loadProject, 
      createNewProject, 
      updateProject, 
      deleteProject,
      importProject,
      addItem,
      updateItem,
      deleteItem,
      addSubArea,
      removeSubArea,
      getNextCode,
      duplicateItem,
      saveProjectFile,
      saveProjectAsFile
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};
