
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { ArrowRight, Plus, Trash2, MapPin, LayoutTemplate, Upload, Image as ImageIcon, ArrowLeft } from 'lucide-react';
import { fileToBase64 } from '../utils/storage';

const AreaSetup: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentProject, loadProject, addSubArea, removeSubArea, updateProject } = useProject();
  
  const [newArea, setNewArea] = useState('');

  useEffect(() => {
    if (projectId && !currentProject) {
      loadProject(projectId);
    }
  }, [projectId, currentProject, loadProject]);

  if (!currentProject) return <div>Loading...</div>;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newArea.trim()) {
      addSubArea(newArea.trim());
      setNewArea('');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const base64 = await fileToBase64(e.target.files[0]);
        updateProject({
            ...currentProject,
            logo: base64,
            updatedAt: new Date().toISOString()
        });
      } catch(e) {
        alert("Failed to upload logo");
      }
    }
  };

  const handleContinue = () => {
    navigate(`/project/${projectId}`);
  };

  return (
    <div className="min-h-screen p-6 flex items-center justify-center relative bg-vision-bg transition-colors duration-500">
       {/* Background Ambience */}
       <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[600px] bg-gradient-to-tr from-vision-primary/5 to-blue-200/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="glass-panel max-w-5xl w-full p-8 md:p-12 relative z-10 shadow-dreamy border-white/60">
        
        {/* Header with Back Button */}
        <div className="flex items-center justify-start mb-8 border-b border-white/40 pb-4">
             <button 
                onClick={() => navigate(-1)} 
                className="group flex items-center gap-2 text-slate-700 hover:text-vision-primary transition-colors text-sm font-bold uppercase tracking-wider"
             >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                Back
             </button>
        </div>

        <div className="text-center mb-12">
           <div className="flex justify-center mb-6">
             <div className="p-4 bg-white/50 rounded-2xl shadow-sm border border-white/50 backdrop-blur-md">
               <LayoutTemplate className="w-8 h-8 text-vision-primary" />
             </div>
           </div>
           <h2 className="text-3xl text-slate-800 font-serif font-bold mb-3">Configure Areas</h2>
           <p className="text-slate-700 text-sm font-medium">Define specific locations (e.g. Lobby, Restaurant) for your project.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
           {/* LEFT COLUMN - BRANDING & INPUT */}
           <div className="space-y-8">
              
              {/* LOGO SECTION */}
              <div className="glass-card p-6 bg-white/40 border-white/50">
                  <label className="text-xs uppercase tracking-widest text-slate-800 font-bold mb-4 block">Project Logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 bg-white/80 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm border border-white/60 shrink-0">
                        {currentProject.logo ? (
                            <img src={currentProject.logo} alt="Project Logo" className="w-full h-full object-contain p-2" />
                        ) : (
                            <ImageIcon className="w-8 h-8 text-slate-400" />
                        )}
                    </div>
                    <div className="flex-1">
                        <label className="cursor-pointer inline-flex items-center gap-2 bg-white text-slate-800 px-4 py-2 rounded-full text-xs font-bold hover:bg-vision-primary hover:text-white transition-colors border border-gray-200 hover:border-vision-primary shadow-sm" title="Upload Project Logo">
                            <Upload className="w-3 h-3" />
                            {currentProject.logo ? 'Change' : 'Upload'}
                            <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                        </label>
                    </div>
                  </div>
              </div>

              {/* ADD AREA FORM */}
              <form onSubmit={handleAdd} className="glass-card p-6 bg-white/40 border-white/50">
                 <label className="text-xs uppercase tracking-widest text-slate-800 font-bold mb-4 block">Add New Area</label>
                 <div className="flex flex-col gap-4">
                   <Input 
                     placeholder="Area Name (e.g. Main Lobby)" 
                     value={newArea}
                     onChange={(e) => setNewArea(e.target.value)}
                     title="Enter new area name"
                     className="text-slate-800 placeholder:text-slate-500 font-medium bg-white/60 focus:bg-white/90"
                   />
                   <Button type="submit" variant="secondary" className="w-full text-slate-700 font-bold border-white/60" title="Add this area to project">
                     <Plus className="w-4 h-4 mr-2" /> Add Area
                   </Button>
                 </div>
              </form>
           </div>

           {/* RIGHT COLUMN - LIST SECTION */}
           <div className="flex flex-col h-full bg-white/30 rounded-3xl border border-white/50 overflow-hidden relative backdrop-blur-md shadow-inner">
              <div className="absolute top-0 right-0 text-[10px] font-bold text-slate-800 bg-white/80 px-3 py-1 rounded-bl-xl z-10 border-b border-l border-white/50 shadow-sm">
                 {currentProject.subAreas.length} Defined
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[300px] max-h-[500px] custom-scrollbar">
                 {currentProject.subAreas.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500">
                       <MapPin className="w-12 h-12 mb-2 opacity-40 text-slate-400" />
                       <span className="text-xs font-bold uppercase tracking-wider">No Areas Yet</span>
                    </div>
                 ) : (
                    currentProject.subAreas.map(area => (
                       <div key={area} className="flex justify-between items-center p-4 bg-white/70 rounded-xl hover:bg-white/95 transition-all duration-300 group shadow-sm border border-white/40">
                          <div className="flex items-center gap-3">
                             <div className="w-2 h-2 bg-vision-primary rounded-full shadow-[0_0_10px_rgba(127,231,255,0.5)]"></div>
                             <span className="text-slate-800 font-bold text-sm">{area}</span>
                          </div>
                          <button 
                            onClick={() => removeSubArea(area)}
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-full transition-colors"
                            title="Remove Area"
                          >
                             <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    ))
                 )}
              </div>
           </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/30 flex justify-end">
           <Button onClick={handleContinue} className="px-10 py-4 text-sm shadow-xl shadow-vision-primary/20" title="Complete setup and go to dashboard">
             Finish Setup <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
        </div>

      </div>
    </div>
  );
};

export default AreaSetup;
