
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import Button from '../components/ui/Button';
import { AppLogo } from '../components/ui/AppLogo';
import { Plus, FolderOpen, Upload, Trash2, X } from 'lucide-react';
import { Project } from '../types';

const Welcome: React.FC = () => {
  const navigate = useNavigate();
  const { projects, loadProject, importProject, deleteProject } = useProject();
  const [lang, setLang] = useState<'EN' | 'ES'>('EN');
  const [showProjectList, setShowProjectList] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenProject = (id: string) => {
    loadProject(id);
    navigate(`/project/${id}`);
  };

  const handleImportClick = () => {
    // Critical fix: Reset input value explicitly so onChange fires even if same file is selected
    if (fileInputRef.current) {
        fileInputRef.current.value = ''; 
        fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = e.target?.result as string;
        const projectData = JSON.parse(json) as Project;
        
        // Basic Validation
        if (!projectData.name || !projectData.items) {
           throw new Error("Invalid project file structure");
        }

        const id = await importProject(projectData);
        if (id) {
           navigate(`/project/${id}`);
        } else {
           alert("Import failed to generate ID");
        }
      } catch (error) {
        console.error(error);
        alert("Error importing project file. Please ensure it is a valid JSON file.");
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteProject = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to permanently delete this project?")) {
      deleteProject(id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative p-6 overflow-hidden transition-colors duration-500">
      
      {/* Background Logo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0 pointer-events-none">
        <AppLogo className="w-[800px] h-[800px] opacity-[0.03] animate-slow-pulse" />
      </div>

      <div className="z-10 max-w-3xl w-full flex flex-col items-center text-center relative">
        <div className="mb-10 w-full relative">
            <h1 className="text-8xl text-slate-800 mb-2 tracking-tighter font-serif drop-shadow-sm opacity-90 relative z-10">LuxeSpecs</h1>
            <div className="h-1 w-24 bg-gradient-to-r from-vision-primary to-vision-accent mx-auto rounded-full mb-4"></div>
            <p className="text-slate-400 font-bold tracking-[0.4em] text-xs uppercase">FF&E Specification Manager</p>
        </div>

        {/* Language Toggle */}
        <div className="flex p-1.5 bg-slate-200/50 rounded-full mb-8 shadow-[inset_2px_2px_5px_#d1d5db,inset_-2px_-2px_5px_#ffffff]">
          <button 
            onClick={() => setLang('EN')} 
            className={`px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${lang === 'EN' ? 'bg-white text-vision-primary shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
          >
            EN
          </button>
          <button 
            onClick={() => setLang('ES')} 
            className={`px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 ${lang === 'ES' ? 'bg-white text-vision-primary shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
          >
            ES
          </button>
        </div>

        {!showProjectList ? (
          <div className="w-full flex flex-col items-center">
             
             {/* Primary Actions */}
             <div className="flex flex-col gap-4 w-full max-w-lg mb-8">
                <div className="flex flex-col md:flex-row gap-4 w-full">
                    <Button onClick={() => navigate('/create')} className="flex-1 py-4 text-sm shadow-xl shadow-vision-primary/20 hover:scale-[1.02]" title="Start a new specification project">
                    <Plus className="w-5 h-5 mr-2" />
                    {lang === 'EN' ? 'New Project' : 'Nuevo Proyecto'}
                    </Button>
                    <Button variant="secondary" onClick={handleImportClick} className="flex-1 py-4 text-sm hover:scale-[1.02]" title="Import from JSON file">
                    <Upload className="w-5 h-5 mr-2" />
                    {lang === 'EN' ? 'Import File' : 'Importar Archivo'}
                    </Button>
                    <input 
                        type="file" 
                        accept=".json" 
                        ref={fileInputRef} 
                        className="hidden" 
                        onChange={handleFileChange}
                        onClick={(e) => { (e.target as HTMLInputElement).value = '' }} // Ensure reset happens on click
                    />
                </div>
                
                {/* View Existing Projects Button */}
                {projects.length > 0 && (
                    <Button variant="ghost" onClick={() => setShowProjectList(true)} className="w-full py-3 text-sm bg-white/40 hover:bg-white/60 text-slate-500 hover:text-vision-primary border border-white/40" title="View all projects">
                       <FolderOpen className="w-4 h-4 mr-2" />
                       {lang === 'EN' ? `Open Existing Project (${projects.length})` : `Abrir Proyecto (${projects.length})`}
                    </Button>
                )}
             </div>
          </div>
        ) : (
          <div className="w-full max-w-lg animate-in fade-in slide-in-from-bottom-8 duration-500">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs text-slate-400 font-bold uppercase tracking-widest">All Projects</h3>
                <button onClick={() => setShowProjectList(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-5 h-5" />
                </button>
             </div>
             
             <div className="max-h-96 overflow-y-auto mb-8 w-full text-left space-y-3 px-2 custom-scrollbar pb-4">
                 {projects.map(p => (
                   <div 
                    key={p.id}
                    onClick={() => handleOpenProject(p.id)}
                    title={`Open ${p.name}`}
                    className="group p-5 glass-card cursor-pointer flex justify-between items-center bg-white/40 hover:bg-white/80"
                   >
                     <div>
                       <div className="font-serif font-bold text-lg text-slate-700">{p.name}</div>
                       <div className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-bold">
                         Last Edit: {new Date(p.updatedAt).toLocaleDateString()}
                       </div>
                     </div>
                     <button 
                        onClick={(e) => handleDeleteProject(e, p.id)}
                        className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Project"
                     >
                        <Trash2 className="w-4 h-4" />
                     </button>
                   </div>
                 ))}
             </div>
             
             <Button variant="ghost" onClick={() => setShowProjectList(false)} className="mx-auto text-slate-400" title="Return to Main Menu">
               Back to Menu
             </Button>
          </div>
        )}
      </div>
      
      <div className="absolute bottom-6 font-sans text-[10px] uppercase tracking-[0.2em] text-slate-300 font-bold">
        LuxeSpecs • v1.2 • Silver Edition
      </div>
    </div>
  );
};

export default Welcome;
