
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { CATEGORIES, Item, UpholsteryDetail } from '../types';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { AppLogo } from '../components/ui/AppLogo';
import { ArrowLeft, Save, Trash2, Image as ImageIcon, X, AlertTriangle, LayoutGrid, Plus, CheckCircle, XCircle, Copy, Link as LinkIcon, Scissors, Upload, FileText, Sparkles, Loader2, History, ChevronDown, RotateCcw, Ruler, Paperclip, Box, ArrowUp, ArrowRight, Circle, Eye, ExternalLink } from 'lucide-react';
import { fileToBase64 } from '../utils/storage';
import { v4 as uuidv4 } from 'uuid';
import { GoogleGenAI } from "@google/genai";
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF Worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs`;

type TabType = 'details' | 'dimensions' | 'images' | 'upholstery' | 'attachments';

const DimensionInput = ({ 
  label, 
  value, 
  onChange, 
  icon: Icon,
  projectUnits 
}: { 
  label: string, 
  value: string | undefined, 
  onChange: (val: string) => void,
  icon: any,
  projectUnits: string | undefined
}) => {
    // Provide all common units to allow flexibility regardless of project settings
    const units = ['mm', 'cm', 'm', 'in', 'ft', '"', "'"];
    
    const handleUnitClick = (u: string) => {
        const current = (value || '').trim();
        // Regex to separate numeric value from potential unit suffix
        const match = current.match(/^([\d\.\s]+)(.*)$/);
        
        if (match) {
             // Keep the number, replace the suffix
             onChange(`${match[1].trim()} ${u}`);
        } else {
             // If input is empty or non-numeric start, just append
             onChange(`${current} ${u}`.trim());
        }
    };

    return (
        <div className="group relative bg-white/40 p-5 rounded-2xl border border-white/50 hover:border-vision-primary transition-all shadow-sm focus-within:shadow-md focus-within:bg-white/60 focus-within:border-vision-primary/50">
             <div className="flex justify-between items-center mb-3">
                <label className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center gap-2 group-focus-within:text-vision-primary transition-colors">
                    <Icon className="w-4 h-4" /> {label}
                </label>
             </div>
             <div className="relative">
                <input 
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full text-3xl font-mono font-bold text-slate-700 bg-transparent outline-none placeholder:text-slate-300 transition-colors"
                    placeholder="-"
                />
                <div className="flex gap-1 mt-3 overflow-x-auto pb-1 opacity-50 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity no-scrollbar">
                    {units.map(u => (
                        <button 
                           key={u}
                           onClick={() => handleUnitClick(u)}
                           className="text-[10px] bg-white border border-slate-200 hover:bg-vision-soft hover:border-vision-primary text-slate-500 hover:text-vision-primary font-bold px-2 py-1 rounded-md transition-all shadow-sm min-w-[30px]"
                           title={`Set unit to ${u}`}
                        >
                            {u}
                        </button>
                    ))}
                </div>
             </div>
        </div>
    );
};

// PDF Thumbnail Component
const PdfThumbnail: React.FC<{ base64: string, className?: string }> = ({ base64, className }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        const renderThumb = async () => {
            if (!canvasRef.current) return;
            try {
                const loadingTask = pdfjsLib.getDocument(base64);
                const pdf = await loadingTask.promise;
                const page = await pdf.getPage(1);
                
                const viewport = page.getViewport({ scale: 0.5 }); // Low scale for thumbnail
                const canvas = canvasRef.current;
                const context = canvas.getContext('2d');
                
                if (context) {
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;

                    const renderContext = {
                        canvasContext: context,
                        viewport: viewport,
                    };
                    await page.render(renderContext).promise;
                    setLoading(false);
                }
            } catch (e) {
                console.error("PDF Thumb error", e);
                setError(true);
                setLoading(false);
            }
        };
        renderThumb();
    }, [base64]);

    if (error) return <div className="w-full h-full flex items-center justify-center bg-red-50 text-red-300"><FileText className="w-8 h-8" /></div>;

    return (
        <div className={`relative overflow-hidden ${className}`}>
             {loading && (
                 <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                     <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                 </div>
             )}
             <canvas ref={canvasRef} className="w-full h-full object-contain" />
        </div>
    );
};

const ItemEditor: React.FC = () => {
  const { projectId, itemId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentProject, loadProject, updateItem, deleteItem, duplicateItem, getNextCode, addSubArea } = useProject();
  const [item, setItem] = useState<Item | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // UI State
  const [activeTab, setActiveTab] = useState<TabType>('details');

  // AI State
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Duplicate Modal State
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateTargetArea, setDuplicateTargetArea] = useState('');
  const [duplicateNewCode, setDuplicateNewCode] = useState('');

  // Unsaved Changes Modal State
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{path: string, state?: any} | null>(null);

  // Quick Add Area State
  const [isAddingNewArea, setIsAddingNewArea] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');

  // Linking State
  const [selectedLink, setSelectedLink] = useState('');

  useEffect(() => {
    if (projectId && !currentProject) {
      const found = loadProject(projectId);
      if (!found) {
        setError('Project not found');
        setLoading(false);
      }
    }
  }, [projectId, currentProject, loadProject]);

  useEffect(() => {
    if (currentProject && itemId) {
      const found = currentProject.items.find(i => i.id === itemId);
      if (found) {
        const loadedItem = JSON.parse(JSON.stringify(found));
        // Migration: Ensure pdfAttachments exists, migrate legacy single attachment if needed
        if (!loadedItem.pdfAttachments) {
            loadedItem.pdfAttachments = loadedItem.pdfAttachment ? [loadedItem.pdfAttachment] : [];
        }
        setItem(loadedItem);
        setLoading(false);
      } else {
        setError('Item not found');
        setLoading(false);
      }
    }
  }, [currentProject, itemId]);

  const handleChange = (field: keyof Item, value: any) => {
    if (!item) return;
    setItem({ ...item, [field]: value });
    setHasChanges(true);
  };

  const handleImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (!item || !e.target.files?.[0]) return;
    try {
        const base64 = await fileToBase64(e.target.files[0]);
        const newImages = [...item.images];
        newImages[index] = base64;
        setItem({ ...item, images: newImages });
        setHasChanges(true);
    } catch(e) {
        alert("Failed to process image.");
    }
  };

  const removeImage = (index: number) => {
    if (!item) return;
    const newImages = [...item.images];
    newImages[index] = ""; 
    const filtered = newImages.filter(img => img && img.length > 0);
    setItem({ ...item, images: filtered });
    setHasChanges(true);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!item || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (file.type !== 'application/pdf') {
        alert("Please upload a valid PDF file.");
        return;
    }
    if (file.size > 10 * 1024 * 1024) {
        alert("PDF file is too large. Max 10MB.");
        return;
    }

    try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
             const base64 = event.target?.result as string;
             // Append to array
             const newAttachments = [...(item.pdfAttachments || []), base64];
             setItem({ ...item, pdfAttachments: newAttachments });
             setHasChanges(true);
        };
        reader.onerror = () => alert("Failed to read PDF file");
    } catch (e) {
        alert("Error uploading PDF");
    }
  };

  const removePdf = (index: number) => {
     if (!item || !item.pdfAttachments) return;
     const newAttachments = item.pdfAttachments.filter((_, i) => i !== index);
     setItem({ ...item, pdfAttachments: newAttachments });
     setHasChanges(true);
  };

  const handleViewPdf = (base64: string) => {
    // Convert base64 to blob to open in new tab
    try {
        const binaryString = window.atob(base64.split(',')[1]);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    } catch (e) {
        alert("Could not open PDF");
    }
  };

  const handleAddLink = () => {
    if (!item || !selectedLink) return;
    const currentLinks = item.relatedItemIds || [];
    if (!currentLinks.includes(selectedLink)) {
       handleChange('relatedItemIds', [...currentLinks, selectedLink]);
    }
    setSelectedLink('');
  };

  const removeLink = (linkId: string) => {
    if (!item || !item.relatedItemIds) return;
    const newLinks = item.relatedItemIds.filter(id => id !== linkId);
    handleChange('relatedItemIds', newLinks);
  };

  // --- Upholstery Handlers ---
  const toggleUpholstery = (isUpholstered: boolean) => {
    if (!item) return;
    const currentUpholstery = item.upholstery || [];
    const newUpholstery = isUpholstered && currentUpholstery.length === 0 
        ? [{ id: uuidv4(), location: 'Main Fabric', fabric: '', color: '', supplier: '', reference: '', comments: '' }] 
        : currentUpholstery;

    setItem({ ...item, isUpholstered, upholstery: newUpholstery });
    setHasChanges(true);
  };

  const addUpholsteryDetail = () => {
      if (!item) return;
      const newDetail: UpholsteryDetail = { 
          id: uuidv4(), 
          location: '', 
          fabric: '', 
          color: '', 
          supplier: '', 
          reference: '', 
          comments: '' 
      };
      setItem({ ...item, upholstery: [...(item.upholstery || []), newDetail] });
      setHasChanges(true);
  };

  const updateUpholsteryDetail = (id: string, field: keyof UpholsteryDetail, value: any) => {
      if (!item || !item.upholstery) return;
      const updated = item.upholstery.map(u => u.id === id ? { ...u, [field]: value } : u);
      setItem({ ...item, upholstery: updated });
      setHasChanges(true);
  };

  const removeUpholsteryDetail = (id: string) => {
      if (!item || !item.upholstery) return;
      const updated = item.upholstery.filter(u => u.id !== id);
      setItem({ ...item, upholstery: updated });
      setHasChanges(true);
  };

  const handleUpholsteryImage = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (!item || !e.target.files?.[0]) return;
    try {
        const base64 = await fileToBase64(e.target.files[0]);
        updateUpholsteryDetail(id, 'image', base64);
    } catch (err) {
        alert("Failed to upload texture image");
    }
  };

  // --- AI GENERATION ---
  const handleAiGenerate = async () => {
    if (!item || !item.name) {
        alert("Please enter an Item Name first to guide the AI.");
        return;
    }
    
    setIsGeneratingAi(true);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
        const categoryName = CATEGORIES.find(c => c.id === item.categoryId)?.name || 'Furniture';
        
        const prompt = `Write a professional, high-end interior design specification description for the following item:
        Category: ${categoryName}
        Item Name: ${item.name}
        Type: ${item.type || 'Custom'}
        Dimensions: ${item.width || '?'} W x ${item.depth || '?'} D x ${item.height || '?'} H
        
        The description should be elegant, detailing potential construction quality, materials, typical high-end finishes appropriate for this type of object, and its aesthetic appeal. Do not invent specific brands unless 'Running Line' is specified. Keep it concise, technical yet elegant, suitable for a luxury hotel FF&E spec book. Maximum 60 words.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const text = response.text;
        if (text) {
            handleChange('description', text.trim());
        }
    } catch (e) {
        console.error(e);
        alert("Failed to generate description. Please ensure your API key is configured.");
    } finally {
        setIsGeneratingAi(false);
    }
  };

  const getReturnState = () => {
      const state = location.state as any;
      return {
          path: state?.returnPath || `/project/${projectId}/category/${item?.categoryId || 'all'}`,
          state: state ? {
              searchQuery: state.searchQuery,
              filterStatus: state.filterStatus,
              filterArea: state.filterArea
          } : { 
              filterArea: item?.subArea || 'General' 
          }
      };
  };

  const handleSave = () => {
    if (item) {
      try {
        updateItem(item);
        setHasChanges(false);
        const { path, state } = getReturnState();
        navigate(path, { state });
      } catch (e) {
        // Error alerting handled in context
      }
    }
  };

  // --- Navigation Logic with Unsaved Check ---
  const attemptNavigation = (path: string, state?: any) => {
    if (hasChanges) {
      setPendingNavigation({ path, state });
      setShowUnsavedModal(true);
    } else {
      navigate(path, { state });
    }
  };

  const confirmDiscard = () => {
    setShowUnsavedModal(false);
    if (pendingNavigation) {
      navigate(pendingNavigation.path, { state: pendingNavigation.state });
    }
  };

  const saveAndContinue = () => {
    if (item) {
      updateItem(item);
      setHasChanges(false);
      setShowUnsavedModal(false);
      if (pendingNavigation) {
        navigate(pendingNavigation.path, { state: pendingNavigation.state });
      }
    }
  };

  // --- Duplicate Logic ---
  const openDuplicateModal = () => {
    if (!item) return;
    const nextCode = getNextCode(item.categoryId);
    setDuplicateNewCode(nextCode);
    setDuplicateTargetArea(item.subArea || '');
    setShowDuplicateModal(true);
  };

  const confirmDuplicate = async () => {
    if (!item) return;
    try {
      const newId = await duplicateItem(item.id, duplicateTargetArea, duplicateNewCode);
      setShowDuplicateModal(false);
      navigate(`/project/${projectId}/item/${newId}`, { replace: true });
    } catch (e) {
      // Alert handled in context
    }
  };

  const handleQuickAddArea = () => {
    if(!newAreaName.trim()) return;
    addSubArea(newAreaName.trim());
    handleChange('subArea', newAreaName.trim()); 
    setNewAreaName('');
    setIsAddingNewArea(false);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-vision-gradient">
         <div className="glass-panel p-8 text-center max-w-sm">
            <AlertTriangle className="w-12 h-12 text-vision-primary mx-auto mb-4" />
            <h3 className="text-xl font-medium mb-4 text-slate-800">{error}</h3>
            <Button onClick={() => navigate('/')} variant="outline" className="mx-auto" title="Return to Welcome Screen">
              Back to Home
            </Button>
         </div>
      </div>
    );
  }

  if (loading || !item || !currentProject) {
    return (
      <div className="flex items-center justify-center h-screen bg-vision-gradient">
        <div className="text-vision-primary font-bold animate-pulse">Loading Editor...</div>
      </div>
    );
  }

  const category = CATEGORIES.find(c => c.id === item.categoryId);
  const availableToLink = currentProject.items.filter(i => i.id !== item.id);
  const dashboardPath = `/project/${projectId}`;
  const categoryListPath = `/project/${projectId}/category/${item.categoryId}`;
  const attachments = item.pdfAttachments || [];
  
  // Tab Button Helper
  const TabButton = ({ id, label, icon: Icon, hasData }: { id: TabType, label: string, icon: any, hasData?: boolean }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all duration-300 border ${
        activeTab === id
          ? 'bg-slate-800 text-white border-slate-800 shadow-lg scale-105' 
          : 'bg-white/40 text-slate-500 border-white/50 hover:bg-white/80 hover:text-vision-primary hover:border-white'
      }`}
    >
      <Icon className={`w-4 h-4 ${activeTab === id ? 'text-vision-primary' : 'opacity-70'}`} />
      {label}
      {hasData && activeTab !== id && (
        <span className="w-1.5 h-1.5 rounded-full bg-vision-primary ml-1 shadow-sm"></span>
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-vision-gradient dark:bg-vision-gradient-dark flex flex-col font-sans pb-20 relative transition-colors duration-500">
      
      {/* UNSAVED CHANGES MODAL */}
      {showUnsavedModal && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="glass-panel p-8 w-full max-w-md shadow-spatial">
             <div className="flex items-center gap-4 mb-4 text-vision-primary">
                <AlertTriangle className="w-8 h-8" />
                <h3 className="text-xl font-serif text-slate-800">Unsaved Changes</h3>
             </div>
             <p className="text-slate-500 mb-8 text-sm">
               You have modified this specification without saving. What would you like to do?
             </p>
             <div className="flex flex-col gap-3">
                <Button onClick={saveAndContinue} title="Save current changes and continue">
                   <Save className="w-4 h-4 mr-2" /> Save & Continue
                </Button>
                <Button onClick={confirmDiscard} variant="ghost" className="text-red-500 hover:bg-red-50 hover:text-red-600 bg-red-50/30" title="Discard unsaved changes">
                   <Trash2 className="w-4 h-4 mr-2" /> Discard Changes
                </Button>
                <Button onClick={() => setShowUnsavedModal(false)} variant="ghost" title="Keep editing">
                   <RotateCcw className="w-4 h-4 mr-2" /> Keep Editing
                </Button>
             </div>
          </div>
        </div>
      )}

      {/* DUPLICATE MODAL */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-panel p-8 w-full max-w-md shadow-spatial">
            <div className="flex justify-between items-center mb-6 border-b border-white/40 pb-4">
              <h3 className="text-lg font-serif text-slate-800">Duplicate Specification</h3>
              <button onClick={() => setShowDuplicateModal(false)} className="text-slate-400 hover:text-red-500 transition-colors" title="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase font-bold tracking-widest text-slate-500 block mb-2">Target Area</label>
                <div className="relative">
                  <select 
                    className="glass-input w-full text-sm appearance-none pr-10 cursor-pointer bg-white/40 hover:bg-white/60 focus:bg-white/80 transition-all border-white/50 shadow-[inset_2px_2px_6px_rgba(255,255,255,0.7),inset_-2px_-2px_6px_rgba(0,0,0,0.05)] text-slate-700 font-medium"
                    value={duplicateTargetArea}
                    onChange={(e) => setDuplicateTargetArea(e.target.value)}
                    title="Select area for the new duplicated item"
                  >
                    <option value="" className="bg-slate-100 text-slate-700">General (No specific area)</option>
                    {currentProject.subAreas.map(area => (
                      <option key={area} value={area} className="bg-slate-100 text-slate-700">{area}</option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div>
                <Input 
                  label="Assign New Code" 
                  value={duplicateNewCode} 
                  onChange={(e) => setDuplicateNewCode(e.target.value)}
                  className="font-mono text-lg"
                  title="Code for the duplicated item"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <Button onClick={() => setShowDuplicateModal(false)} variant="secondary" className="flex-1" title="Cancel duplication">Cancel</Button>
              <Button onClick={confirmDuplicate} className="flex-1" title="Confirm duplicate item">Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="glass-panel mx-6 mt-4 p-4 flex justify-between items-center sticky top-4 z-30 mb-8 border border-white/60">
        <div className="flex items-center gap-4">
           <button 
             onClick={() => {
                const { path, state } = getReturnState();
                attemptNavigation(path, state);
             }} 
             className="text-slate-500 hover:text-vision-primary transition-colors p-2 hover:bg-white/50 rounded-full"
             title="Return to List"
           >
             <ArrowLeft className="w-5 h-5" />
           </button>
           
           <div className="h-6 w-px bg-slate-300 mx-2"></div>
           
           <button 
             onClick={() => attemptNavigation(dashboardPath, { filterArea: item.subArea || 'General' })}
             className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:text-vision-primary transition-colors text-slate-700"
             title="Return to Project Dashboard"
           >
             <LayoutGrid className="w-4 h-4" />
             Dashboard
           </button>

           <div className="ml-6 hidden md:block">
             <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">{category?.name}</div>
             <h1 className="text-xl font-mono font-bold text-slate-800">{item.code}</h1>
           </div>
        </div>
        <div className="flex items-center gap-3">
           {/* Status Selector in Header */}
           <div className="relative group hidden md:block z-50 mr-2">
              <select
                value={item.status || 'Pending'}
                onChange={(e) => handleChange('status', e.target.value)}
                className={`appearance-none pl-3 pr-8 py-2 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-all border shadow-sm outline-none focus:ring-2 focus:ring-vision-primary/50 backdrop-blur-md ${
                     item.status === 'Approved' ? 'bg-green-500/10 text-green-700 border-green-500/20 hover:bg-green-500/20' :
                     item.status === 'Cancelled' ? 'bg-red-500/10 text-red-700 border-red-500/20 hover:bg-red-500/20' :
                     'bg-slate-500/10 text-slate-600 border-slate-500/20 hover:bg-slate-500/20'
                }`}
                title="Change Item Status"
              >
                 <option value="Pending" className="bg-slate-100 text-slate-700">Pending</option>
                 <option value="Approved" className="bg-slate-100 text-slate-700">Approved</option>
                 <option value="Cancelled" className="bg-slate-100 text-slate-700">Cancelled</option>
              </select>
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-50">
                <ChevronDown className="w-3 h-3" />
              </div>
           </div>

           {hasChanges && <span className="text-xs font-bold text-orange-500 bg-orange-50 px-3 py-1 rounded-full border border-orange-100 animate-pulse hidden md:inline-block">Unsaved Changes</span>}
           <Button onClick={openDuplicateModal} variant="secondary" className="hidden md:flex" title="Create a copy of this item">
             <Copy className="w-4 h-4 mr-2" /> Duplicate
           </Button>
           <Button onClick={handleSave} className="shadow-lg shadow-vision-primary/30" title="Save Changes">
             <Save className="w-4 h-4 mr-2" /> Save & Close
           </Button>
        </div>
      </header>

      <div className="flex-1 px-6 max-w-[1200px] mx-auto w-full">
        
        {/* Reference Code Hero */}
        <div className="flex flex-col items-center mb-10 relative z-20">
             <div className="glass-card p-6 px-12 flex flex-col items-center border border-white/60 shadow-dreamy bg-white/40 backdrop-blur-xl transform hover:scale-105 transition-transform duration-500 mb-6">
                <label className="text-[10px] uppercase font-black tracking-[0.3em] block mb-2 text-slate-400">Reference Code</label>
                <input 
                  type="text" 
                  value={item.code} 
                  onChange={(e) => handleChange('code', e.target.value)}
                  className="glass-input text-4xl font-mono font-bold text-slate-800 text-center w-80 h-16 !rounded-xl !bg-white/50 !backdrop-blur-3xl hover:!bg-gradient-to-tr hover:!from-white/60 hover:!via-vision-soft/40 hover:!to-vision-mint/40 border-white/60 shadow-[inset_2px_2px_6px_rgba(203,213,225,0.4),inset_-2px_-2px_6px_#ffffff] transition-all duration-500 focus:ring-0"
                  title="Unique Item Identification Code"
                />
             </div>

             {/* MAIN IMAGE CIRCLE ICON */}
             <div className="mb-8 relative group">
                <div className="absolute inset-0 bg-vision-primary/20 rounded-full blur-2xl group-hover:blur-3xl transition-all duration-500 opacity-0 group-hover:opacity-60"></div>
                <div className="w-32 h-32 rounded-full glass-panel p-2 flex items-center justify-center overflow-hidden border-4 border-white/60 shadow-dreamy bg-white/60 backdrop-blur-2xl relative z-10 transition-transform duration-500 group-hover:scale-105 group-hover:border-vision-primary/30">
                     {item.images[0] ? (
                        <div className="w-full h-full rounded-full overflow-hidden shadow-inner">
                             <img src={item.images[0]} alt="Spec Preview" className="w-full h-full object-cover opacity-95 group-hover:opacity-100 transition-opacity" />
                        </div>
                     ) : (
                        <div className="flex items-center justify-center w-full h-full bg-white/40 rounded-full">
                            <AppLogo className="w-16 h-16 opacity-40 grayscale group-hover:grayscale-0 group-hover:opacity-80 transition-all" />
                        </div>
                     )}
                </div>
             </div>

             {/* Tab Navigation */}
             <div className="flex flex-wrap justify-center gap-3 p-2 rounded-full glass-panel border border-white/60 bg-white/30 backdrop-blur-xl shadow-lg">
                <TabButton id="details" label="Details" icon={FileText} />
                <TabButton id="dimensions" label="Dimensions" icon={Ruler} hasData={!!(item.width || item.height || item.depth || item.diameter)} />
                <TabButton id="images" label="Images" icon={ImageIcon} hasData={item.images.some(i => !!i)} />
                <TabButton id="upholstery" label="Upholstery" icon={Scissors} hasData={!!item.isUpholstered} />
                <TabButton id="attachments" label="Attachments" icon={Paperclip} hasData={attachments.length > 0} />
             </div>
        </div>

        <div className="glass-panel p-8 md:p-12 relative shadow-spatial min-h-[600px] animate-in fade-in duration-500">
           
           {/* === TAB: DETAILS === */}
           {activeTab === 'details' && (
             <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                 {/* Project Context Row */}
                 <div className="flex flex-col md:flex-row gap-8 pb-8 border-b border-white/40">
                    <div className="flex-1">
                       <div className="text-[10px] uppercase text-slate-400 font-bold tracking-widest mb-1">Project</div>
                       <div className="font-serif text-lg text-slate-800">{currentProject.name}</div>
                    </div>
                    <div className="flex gap-4">
                       <Input 
                         label="QTY"
                         type="number"
                         className="w-24 text-right font-mono text-lg"
                         value={item.quantity}
                         onChange={(e) => handleChange('quantity', parseInt(e.target.value))}
                         title="Item Quantity"
                       />
                       <Input 
                         label="UNIT"
                         className="w-32 uppercase"
                         value={item.unit}
                         onChange={(e) => handleChange('unit', e.target.value)}
                         title="Unit of Measure (e.g. pc, m, sqft)"
                       />
                    </div>
                 </div>

                 {/* Type & Specs Row */}
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-6">
                        {/* Type Selection */}
                        <div className="glass-card p-4 bg-white/50">
                             <label className="text-xs uppercase tracking-widest text-slate-500 font-bold block mb-3">Specification Type</label>
                             <div className="flex gap-4">
                                 {['Custom', 'Running Line'].map(type => (
                                     <label key={type} className="flex items-center gap-2 cursor-pointer select-none group" title={`Set type to ${type}`}>
                                         <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${item.type === type || (type === 'Custom' && !item.type) ? 'bg-vision-primary text-black shadow-sm' : 'bg-white border border-gray-200'}`}>
                                            {(item.type === type || (type === 'Custom' && !item.type)) && <div className="w-2 h-2 bg-white rounded-full"></div>}
                                         </div>
                                         <input 
                                             type="radio" 
                                             name="itemType" 
                                             checked={item.type === type || (type === 'Custom' && !item.type)}
                                             onChange={() => handleChange('type', type)}
                                             className="hidden"
                                         />
                                         <span className="text-sm font-medium text-slate-800 group-hover:text-vision-primary transition-colors">{type} Design</span>
                                     </label>
                                 ))}
                             </div>
                        </div>

                         {/* Running Line Fields */}
                         {item.type === 'Running Line' && (
                             <div className="glass-card p-6 bg-vision-primary/5 border-vision-primary/20 animate-in slide-in-from-top-2 relative overflow-hidden">
                                 <div className="absolute top-0 left-0 bg-vision-primary/20 text-slate-700 text-[9px] font-bold uppercase px-3 py-1 rounded-br-lg backdrop-blur-sm">
                                    Catalog Details
                                 </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                                     <Input label="Brand" value={item.brand || ''} onChange={e => handleChange('brand', e.target.value)} title="Manufacturer Brand" />
                                     <Input label="Collection" value={item.productLine || ''} onChange={e => handleChange('productLine', e.target.value)} title="Product Collection / Line" />
                                     <Input label="Model No." value={item.model || ''} onChange={e => handleChange('model', e.target.value)} title="Manufacturer Model Number" />
                                     <Input label="Finish" value={item.finish || ''} onChange={e => handleChange('finish', e.target.value)} title="Specific Finish / Material" />
                                     <div className="md:col-span-2">
                                          <Input label="URL" value={item.webLink || ''} onChange={e => handleChange('webLink', e.target.value)} title="Link to Product Page" />
                                     </div>
                                 </div>
                             </div>
                         )}

                         {/* Area Assignment */}
                         <div>
                             <div className="flex justify-between items-center mb-2 px-1">
                                 <label className="text-xs uppercase tracking-widest text-slate-500 font-bold block">Area Assignment</label>
                                 {isAddingNewArea ? (
                                    <button onClick={() => setIsAddingNewArea(false)} className="text-[10px] uppercase font-bold text-red-400 hover:text-red-500">Cancel</button>
                                 ) : (
                                    <button 
                                     onClick={() => attemptNavigation(`/project/${projectId}/setup-areas`)}
                                     className="text-[10px] uppercase font-bold text-slate-500 hover:text-vision-primary"
                                     title="Manage Areas"
                                   >
                                     Manage Areas
                                   </button>
                                 )}
                             </div>

                             {isAddingNewArea ? (
                                <div className="flex gap-2 animate-in slide-in-from-top-2 p-1 bg-white/50 rounded-xl border border-white/60">
                                   <input 
                                      value={newAreaName} 
                                      onChange={(e) => setNewAreaName(e.target.value)} 
                                      placeholder="New Area Name..."
                                      className="bg-transparent text-sm w-full outline-none px-2 text-slate-800 placeholder:text-slate-400 font-medium"
                                      autoFocus
                                      title="Enter new area name"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleQuickAddArea();
                                        if (e.key === 'Escape') setIsAddingNewArea(false);
                                      }}
                                   />
                                   <button onClick={handleQuickAddArea} className="px-4 py-1.5 bg-vision-primary text-black rounded-lg text-xs font-bold whitespace-nowrap" title="Add Area">Add</button>
                                </div>
                             ) : (
                                <div className="relative">
                                    <select 
                                      className="w-full glass-input appearance-none cursor-pointer font-medium pr-10 text-slate-700 bg-white/40 hover:bg-white/60 focus:bg-white/80 transition-all border-white/50 shadow-inner"
                                      value={item.subArea || ''}
                                      onChange={(e) => {
                                        if (e.target.value === '___NEW_AREA___') {
                                            setIsAddingNewArea(true);
                                        } else {
                                            handleChange('subArea', e.target.value);
                                        }
                                      }}
                                      title="Assign Item to Area"
                                    >
                                      <option value="" className="bg-slate-100 text-slate-700">-- General / No Specific Area --</option>
                                      {currentProject.subAreas.map(area => (
                                          <option key={area} value={area} className="bg-slate-100 text-slate-700">{area}</option>
                                      ))}
                                      <option disabled className="bg-slate-100 text-slate-400">─────────────────────────</option>
                                      <option value="___NEW_AREA___" className="font-bold text-vision-primary bg-slate-100">+ Create New Area...</option>
                                    </select>
                                     <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                        <ChevronDown className="w-4 h-4" />
                                     </div>
                                </div>
                             )}
                         </div>
                    </div>

                    <div className="space-y-6">
                         {/* Name & Description */}
                         <div className="relative">
                            <div className="flex justify-between items-center mb-2 pl-1">
                                <label className="text-xs uppercase tracking-widest text-vision-primary font-bold">Item Description</label>
                                <button 
                                    onClick={handleAiGenerate}
                                    disabled={isGeneratingAi}
                                    className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest bg-gradient-to-r from-vision-primary/20 to-vision-accent/20 hover:from-vision-primary/40 hover:to-vision-accent/40 text-vision-primary px-3 py-1 rounded-full transition-all border border-vision-primary/20 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Auto-generate description with AI"
                                >
                                    {isGeneratingAi ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                    {isGeneratingAi ? 'Writing...' : 'AI Auto-Write'}
                                </button>
                            </div>
                            <div className="glass-card p-6 space-y-4 bg-white/60">
                              <input 
                                 value={item.name} 
                                 onChange={(e) => handleChange('name', e.target.value)} 
                                 className="font-serif text-2xl w-full bg-transparent border-b border-transparent focus:border-vision-primary/30 outline-none placeholder:text-slate-300 text-slate-800"
                                 placeholder="Item Name"
                                 title="Item Name"
                              />
                              <textarea 
                                rows={8}
                                className="w-full bg-transparent outline-none text-slate-700 leading-relaxed resize-none placeholder:text-slate-300 font-medium text-sm"
                                value={item.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                placeholder="Write detailed specifications..."
                                title="Item Description"
                              />
                            </div>
                         </div>
                    </div>
                 </div>

                 {/* Status & Linking Row */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-white/40">
                    <div className="space-y-4">
                        <label className="text-xs uppercase tracking-widest text-slate-500 font-bold block">Status & Revision</label>
                         <div className="glass-card p-4 bg-white/50 space-y-4">
                            <div>
                                <select
                                    value={item.status || 'Pending'}
                                    onChange={(e) => handleChange('status', e.target.value)}
                                    title="Change Item Status"
                                    className={`w-full glass-input appearance-none cursor-pointer font-medium bg-white/40 backdrop-blur-md shadow-inner transition-all ${
                                        item.status === 'Approved' ? 'text-green-700 border-green-200' :
                                        item.status === 'Cancelled' ? 'text-red-700 border-red-200' :
                                        'text-slate-700 border-white/50'
                                    }`}
                                >
                                    <option value="Pending" className="bg-slate-100 text-slate-700">Pending</option>
                                    <option value="Approved" className="bg-slate-100 text-slate-700">Approved</option>
                                    <option value="Cancelled" className="bg-slate-100 text-slate-700">Cancelled</option>
                                </select>
                            </div>
                            <Input 
                                label="Revision Note" 
                                placeholder="e.g. Initial Issue..."
                                value={item.lastChangeType || ''}
                                onChange={(e) => handleChange('lastChangeType', e.target.value)}
                                title="Log recent changes or revision status"
                            />
                             <div className="flex items-center gap-1 text-[10px] text-slate-400 pl-1">
                               <History className="w-3 h-3" />
                               <span>Modified: {new Date(item.updatedAt).toLocaleString()}</span>
                             </div>
                         </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-xs uppercase tracking-widest text-slate-500 font-bold block">Linked Specifications</label>
                        <div className="glass-card p-4 bg-white/40">
                            <div className="flex gap-2 mb-3">
                              <select 
                                className="flex-1 glass-input text-xs h-9 py-0 bg-white/40 hover:bg-white/60 transition-all shadow-inner border-white/50 text-slate-700"
                                value={selectedLink}
                                onChange={(e) => setSelectedLink(e.target.value)}
                                title="Select item to link"
                              >
                                <option value="" className="bg-slate-100 text-slate-700">Select Item to Link...</option>
                                {availableToLink.map(linkItem => (
                                   <option key={linkItem.id} value={linkItem.id} className="bg-slate-100 text-slate-700">
                                      {linkItem.code} - {linkItem.name}
                                   </option>
                                ))}
                              </select>
                              <Button onClick={handleAddLink} variant="secondary" className="h-9 text-xs px-3" disabled={!selectedLink} title="Link Selected Item">
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>

                            {item.relatedItemIds && item.relatedItemIds.length > 0 ? (
                               <div className="space-y-2">
                                  {item.relatedItemIds.map(linkId => {
                                     const linkedItem = currentProject.items.find(i => i.id === linkId);
                                     return (
                                       <div key={linkId} className="flex justify-between items-center bg-white/60 p-2 rounded-lg border border-white/60 shadow-sm">
                                          <div className="flex flex-col">
                                             <span className="font-mono font-bold text-[10px] text-vision-primary">{linkedItem?.code || 'Unknown'}</span>
                                             <span className="text-[10px] text-slate-700 truncate max-w-[200px]">{linkedItem?.name}</span>
                                          </div>
                                          <button onClick={() => removeLink(linkId)} className="text-slate-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors" title="Remove Link">
                                             <X className="w-3 h-3" />
                                          </button>
                                       </div>
                                     )
                                  })}
                               </div>
                            ) : (
                                <div className="text-[10px] text-slate-400 italic text-center py-2">No linked items.</div>
                            )}
                         </div>
                    </div>
                 </div>

                 {/* Notes */}
                 <div className="glass-card p-4 bg-red-50/50 border-red-100/60 mt-4">
                    <label className="text-xs uppercase tracking-widest text-red-500 font-bold mb-2 block">Important Notes / Warnings</label>
                    <textarea 
                      className="w-full text-red-700/80 font-medium text-sm bg-transparent border-none outline-none resize-none placeholder-red-300"
                      rows={3}
                      value={item.notes || ''}
                      onChange={(e) => handleChange('notes', e.target.value)}
                      placeholder="Add warnings or special instructions..."
                      title="Add special instructions or warnings"
                    />
                 </div>
             </div>
           )}

           {/* === TAB: DIMENSIONS === */}
           {activeTab === 'dimensions' && (
             <div className="flex flex-col items-center justify-center min-h-[400px] animate-in slide-in-from-bottom-4 duration-500">
                 <div className="glass-card p-12 bg-white/60 relative overflow-hidden max-w-3xl w-full">
                   <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                       <Ruler className="w-32 h-32 text-slate-800" />
                   </div>
                   
                   <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-10">
                       <label className="text-sm uppercase tracking-[0.2em] text-slate-500 font-bold">Physical Dimensions</label>
                       <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white/50 px-3 py-1 rounded-full">
                           System: {currentProject.settings?.units || 'Metric'}
                       </div>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <DimensionInput 
                           label="Width" 
                           icon={ArrowRight} 
                           value={item.width} 
                           onChange={(v) => handleChange('width', v)} 
                           projectUnits={currentProject.settings?.units}
                       />
                       <DimensionInput 
                           label="Depth" 
                           icon={Box} 
                           value={item.depth} 
                           onChange={(v) => handleChange('depth', v)} 
                           projectUnits={currentProject.settings?.units}
                       />
                       <DimensionInput 
                           label="Height" 
                           icon={ArrowUp} 
                           value={item.height} 
                           onChange={(v) => handleChange('height', v)} 
                           projectUnits={currentProject.settings?.units}
                       />
                       <DimensionInput 
                           label="Diameter" 
                           icon={Circle} 
                           value={item.diameter} 
                           onChange={(v) => handleChange('diameter', v)} 
                           projectUnits={currentProject.settings?.units}
                       />
                   </div>

                   <div className="mt-12 text-center text-xs text-slate-400 italic bg-white/30 p-4 rounded-xl">
                      Tip: Use the quick unit buttons to append standard units ({currentProject.settings?.units === 'Imperial' ? 'in, ft' : 'mm, cm'}).
                   </div>
                 </div>
             </div>
           )}

           {/* === TAB: IMAGES === */}
           {activeTab === 'images' && (
             <div className="animate-in slide-in-from-bottom-4 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[0, 1, 2].map(idx => (
                      <div key={idx} className="flex flex-col gap-4">
                          <label className="text-xs uppercase tracking-widest text-slate-500 font-bold text-center">
                              {idx === 2 ? "Detail / Context View" : `View ${idx + 1}`}
                          </label>
                          <div className="aspect-square glass-card relative flex items-center justify-center group overflow-hidden bg-white/60 p-4 border-2 border-dashed border-slate-200 hover:border-vision-primary transition-colors">
                            {item.images[idx] ? (
                            <>
                                <img src={item.images[idx]} className="w-full h-full object-contain rounded-lg shadow-sm" />
                                <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                                <button 
                                onClick={() => removeImage(idx)}
                                className="absolute top-3 right-3 bg-white text-red-500 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all scale-90 hover:scale-100 z-10 hover:bg-red-50"
                                title="Remove Image"
                                >
                                <Trash2 className="w-4 h-4" />
                                </button>
                            </>
                            ) : (
                            <label className="cursor-pointer flex flex-col items-center text-slate-400 hover:text-vision-primary transition-colors p-4 text-center w-full h-full justify-center" title={`Upload Image`}>
                                <div className="p-4 bg-slate-50 rounded-full mb-3 group-hover:bg-vision-soft transition-colors">
                                    <ImageIcon className="w-8 h-8 opacity-50" />
                                </div>
                                <span className="text-xs uppercase font-bold tracking-widest">Click to Upload</span>
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(idx, e)} />
                            </label>
                            )}
                          </div>
                      </div>
                    ))}
                </div>
                <div className="mt-8 p-4 bg-blue-50/50 rounded-xl text-center text-xs text-blue-400 font-medium">
                    Supported formats: JPG, PNG. Recommended size: 1000x1000px.
                </div>
             </div>
           )}

           {/* === TAB: UPHOLSTERY === */}
           {activeTab === 'upholstery' && (
             <div className="animate-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
                <div className="glass-card p-6 bg-white/50 mb-8 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-serif text-slate-800">Upholstery Requirements</h3>
                        <p className="text-xs text-slate-400">Manage fabric, leather, or finish details for this item.</p>
                    </div>
                    <div className="flex bg-white/60 rounded-full p-1 border border-white/60 shadow-inner">
                        <button 
                            onClick={() => toggleUpholstery(false)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${!item.isUpholstered ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            NONE
                        </button>
                        <button 
                            onClick={() => toggleUpholstery(true)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${item.isUpholstered ? 'bg-vision-primary text-black shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            REQUIRED
                        </button>
                    </div>
                </div>

                {item.isUpholstered && (
                    <div className="space-y-6">
                        {(!item.upholstery || item.upholstery.length === 0) && (
                            <div className="text-sm text-slate-400 italic text-center py-8 border-2 border-dashed border-slate-200 rounded-2xl">
                                Click "Add Material" to define upholstery details.
                            </div>
                        )}
                        
                        {item.upholstery?.map((uphol, index) => (
                            <div key={uphol.id} className="glass-card p-6 bg-white/70 relative group border border-white/60 shadow-sm hover:shadow-md transition-all">
                                <div className="flex justify-between items-start mb-6 pb-4 border-b border-white/50">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold uppercase bg-slate-800 text-white px-2 py-1 rounded">Material {index + 1}</span>
                                    </div>
                                    <button 
                                        onClick={() => removeUpholsteryDetail(uphol.id)}
                                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                        title="Remove Material"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                
                                <div className="flex flex-col md:flex-row gap-8">
                                    {/* Texture Image */}
                                    <div className="flex flex-col items-center gap-2 shrink-0">
                                        <label className="text-[9px] font-bold uppercase text-slate-400">Swatch / Texture</label>
                                        {uphol.image ? (
                                            <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-white/60 shadow-sm group/img bg-white">
                                                <img src={uphol.image} className="w-full h-full object-cover" />
                                                <button 
                                                    onClick={() => updateUpholsteryDetail(uphol.id, 'image', '')}
                                                    className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                                                    title="Remove Texture"
                                                >
                                                    <X className="w-6 h-6 text-white" />
                                                </button>
                                            </div>
                                        ) : (
                                            <label className="w-24 h-24 bg-white/50 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:bg-white/70 hover:border-vision-primary transition-all text-slate-400 gap-1" title="Upload Texture">
                                                <Upload className="w-5 h-5" />
                                                <span className="text-[8px] font-bold uppercase">Upload</span>
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpholsteryImage(uphol.id, e)} />
                                            </label>
                                        )}
                                    </div>

                                    {/* Fields */}
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input label="Location" value={uphol.location} onChange={(e) => updateUpholsteryDetail(uphol.id, 'location', e.target.value)} title="Placement (e.g. Seat, Back)" placeholder="e.g. Seat Cushion" />
                                        <Input label="Supplier" value={uphol.supplier} onChange={(e) => updateUpholsteryDetail(uphol.id, 'supplier', e.target.value)} title="Fabric Supplier" />
                                        <Input label="Fabric Name" value={uphol.fabric} onChange={(e) => updateUpholsteryDetail(uphol.id, 'fabric', e.target.value)} title="Fabric Name" />
                                        <Input label="Reference" value={uphol.reference} onChange={(e) => updateUpholsteryDetail(uphol.id, 'reference', e.target.value)} title="Reference Code" />
                                        <Input label="Color" value={uphol.color} onChange={(e) => updateUpholsteryDetail(uphol.id, 'color', e.target.value)} title="Colorway" />
                                        <div className="md:col-span-2">
                                            <label className="text-xs uppercase tracking-widest text-slate-400 font-bold ml-1 mb-2 block">Notes / Instructions</label>
                                            <textarea 
                                                className="glass-input w-full min-h-[80px] py-2 resize-y"
                                                value={uphol.comments || ''} 
                                                onChange={(e) => updateUpholsteryDetail(uphol.id, 'comments', e.target.value)} 
                                                placeholder="Specific application instructions, backing, or treatment..." 
                                                title="Additional Upholstery Notes"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        <Button onClick={addUpholsteryDetail} variant="secondary" className="w-full border-dashed border-slate-300 py-4" title="Add another upholstery material">
                            <Plus className="w-4 h-4 mr-2" /> Add New Material
                        </Button>
                    </div>
                )}
             </div>
           )}

           {/* === TAB: ATTACHMENTS === */}
           {activeTab === 'attachments' && (
             <div className="animate-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
                 <div className="glass-card p-8 bg-white/50 text-center">
                    <div className="mb-8">
                       <div className="inline-block p-4 bg-white rounded-full shadow-sm mb-4">
                          <Paperclip className="w-8 h-8 text-vision-primary" />
                       </div>
                       <h3 className="text-xl font-serif text-slate-800">Reference Documents</h3>
                       <p className="text-sm text-slate-400 mt-2">Attach cut sheets, technical drawings, or installation guides (PDF only).</p>
                    </div>
                   
                   {/* GRID LAYOUT FOR ATTACHMENTS */}
                   <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8 text-left">
                       {attachments.map((pdf, idx) => (
                          <div key={idx} className="group relative bg-white p-2 rounded-2xl border border-slate-200 shadow-sm hover:shadow-dreamy-card transition-all hover:scale-[1.02] flex flex-col h-64">
                             {/* PDF PREVIEW THUMBNAIL */}
                             <div className="flex-1 bg-slate-50 rounded-xl overflow-hidden border border-slate-100 relative mb-3">
                                <PdfThumbnail base64={pdf} className="w-full h-full" />
                                
                                {/* Overlay Actions */}
                                <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                    <button 
                                        onClick={() => handleViewPdf(pdf)}
                                        className="bg-white text-slate-700 p-2 rounded-full hover:text-vision-primary hover:scale-110 transition-all shadow-md"
                                        title="View Full PDF"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => removePdf(idx)}
                                        className="bg-white text-red-500 p-2 rounded-full hover:bg-red-50 hover:scale-110 transition-all shadow-md"
                                        title="Delete Attachment"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                             </div>

                             <div className="px-2 pb-2">
                                <div className="flex items-center gap-2 mb-1">
                                    <div className="bg-red-50 text-red-600 px-1.5 py-0.5 rounded text-[9px] font-black uppercase border border-red-100">
                                        PDF
                                    </div>
                                    <span className="text-xs font-bold text-slate-700 truncate block">Document {idx + 1}</span>
                                </div>
                                <span className="text-[10px] text-slate-400 block truncate pl-1">Attached File</span>
                             </div>
                          </div>
                       ))}
                       
                       {/* UPLOAD BUTTON CARD */}
                       <label className="flex flex-col items-center justify-center w-full h-64 rounded-2xl border-2 border-dashed border-slate-300 hover:border-vision-primary hover:bg-vision-primary/5 transition-all cursor-pointer gap-4 group" title="Upload PDF">
                         <div className="p-4 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform group-hover:shadow-md">
                            <Upload className="w-6 h-6 text-slate-400 group-hover:text-vision-primary" />
                         </div>
                         <div className="text-center px-4">
                            <span className="text-xs font-bold text-slate-600 uppercase block mb-1">Click to Upload</span>
                            <span className="text-[10px] text-slate-400">PDF • Max 10MB</span>
                         </div>
                         <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
                       </label>
                   </div>
                 </div>
             </div>
           )}

           {/* DELETE FOOTER */}
           <div className="mt-12 flex justify-between items-center pt-6 border-t border-white/40">
             <div className="flex flex-col">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-white/40 px-3 py-1 rounded-lg self-start">
                    ID: {item.id}
                </div>
             </div>
             <button 
               onClick={() => {
                 if(confirm("Delete this item?")) {
                   deleteItem(item.id);
                   const targetArea = item.subArea || 'General';
                   navigate(categoryListPath, { state: { filterArea: targetArea } }); 
                 }
               }}
               className="text-slate-400 hover:text-red-600 flex items-center gap-2 text-xs font-bold uppercase tracking-widest transition-colors hover:bg-red-50 px-4 py-2 rounded-full"
               title="Delete This Specification"
             >
               <Trash2 className="w-4 h-4" /> Delete Spec
             </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default ItemEditor;
