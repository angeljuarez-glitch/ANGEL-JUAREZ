
export interface Project {
  id: string;
  name: string;
  location?: string;
  area?: string;
  slogan?: string;
  logo?: string; // Base64 string
  authorFirstName: string;
  authorLastName: string;
  createdAt: string;
  updatedAt: string;
  items: Item[];
  subAreas: string[]; 
  settings: ProjectSettings;
}

export interface ProjectSettings {
  language: 'EN' | 'ES';
  units: 'Metric' | 'Imperial';
}

export interface Category {
  id: string;
  code: string;
  name: string;
}

export interface UpholsteryDetail {
  id: string;
  location: string;
  fabric: string;
  color: string;
  reference: string;
  supplier: string;
  comments?: string; 
  image?: string; 
}

export interface Item {
  id: string;
  categoryId: string;
  subArea?: string; 
  code: string; 
  name: string;
  description: string;
  quantity: number;
  unit: string;
  
  type?: 'Custom' | 'Running Line';
  brand?: string;
  productLine?: string;
  model?: string;
  finish?: string; 
  webLink?: string;

  pdfAttachment?: string; 
  pdfAttachments?: string[]; 

  width?: string;
  height?: string;
  depth?: string;
  diameter?: string;
  
  images: string[]; 
  
  relatedItemIds?: string[]; 

  status?: 'Approved' | 'Cancelled' | 'Pending';

  lastChangeType?: string; 

  isUpholstered?: boolean;
  upholstery?: UpholsteryDetail[];

  notes?: string;
  
  updatedAt: string;
  updatedBy: string;
}

export const CATEGORIES: Category[] = [
  { id: 'rugs', code: 'UF000', name: 'Rugs & Carpets' },
  { id: 'drapery', code: 'DR100', name: 'Curtains & Draperies' },
  { id: 'seating', code: 'SE200', name: 'Seating' },
  { id: 'casegoods', code: 'CG300', name: 'Casegoods and Tables' },
  { id: 'lighting', code: 'LU400', name: 'Lighting' },
  { id: 'art', code: 'AA600', name: 'Art & Accessories' },
  { id: 'equipment', code: 'EQ500', name: 'Equipment' },
];
