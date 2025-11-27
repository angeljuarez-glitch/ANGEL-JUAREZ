
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { AppLogo } from '../components/ui/AppLogo';
import { ArrowLeft, Upload, Image as ImageIcon } from 'lucide-react';
import { fileToBase64 } from '../utils/storage';

const CreateProject: React.FC = () => {
  const navigate = useNavigate();
  const { createNewProject } = useProject();
  
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    area: '', 
    slogan: '',
    authorFirstName: '',
    authorLastName: '',
  });
  const [logo, setLogo] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const base64 = await fileToBase64(e.target.files[0]);
      setLogo(base64);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const id = await createNewProject({
        ...formData,
        logo
      });
      navigate(`/project/${id}/setup-areas`);
    } catch(e) {
      // Context handles alerts
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 flex items-center justify-center relative overflow-hidden bg-vision-gradient transition-colors duration-500">
      {/* Background Watermark */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-0 pointer-events-none">
        <AppLogo className="w-[800px] h-[800px] opacity-[0.03] animate-slow-pulse" />
      </div>
      
      {/* Additional Ambient Blob */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-vision-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="glass-panel max-w-4xl w-full p-8 md:p-12 relative z-10 shadow-dreamy border-white/60">
        
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/40">
          <button 
            onClick={() => navigate('/')} 
            title="Return to Welcome Screen"
            className="group flex items-center gap-2 text-slate-500 hover:text-vision-primary transition-colors text-sm font-bold uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back
          </button>
          <h2 className="text-3xl text-slate-800 font-serif font-bold">New Project</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <Input 
                label="Project Name *" 
                required 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="My Project"
                className="text-xl font-serif bg-white/40 focus:bg-white/80 text-slate-800"
                title="Enter the name of your project"
              />
              <Input 
                label="Slogan" 
                value={formData.slogan}
                onChange={e => setFormData({...formData, slogan: e.target.value})}
                placeholder="Subtitle or Slogan"
                className="bg-white/40 focus:bg-white/80 text-slate-800"
                title="Enter a project slogan or subtitle (optional)"
              />
              <Input 
                label="Location" 
                value={formData.location}
                onChange={e => setFormData({...formData, location: e.target.value})}
                placeholder="City, Country"
                className="bg-white/40 focus:bg-white/80 text-slate-800"
                title="Enter the project location"
              />
            </div>

            <div className="glass-card p-6 flex flex-col h-full bg-white/40 border-white/50">
               <label className="text-xs uppercase tracking-widest text-black font-bold mb-6 block">Author Information</label>
               <div className="space-y-4 flex-1">
                 <Input 
                   label="First Name *" 
                   required
                   value={formData.authorFirstName}
                   onChange={e => setFormData({...formData, authorFirstName: e.target.value})}
                   title="Enter author's first name"
                   className="bg-white/60 text-slate-800"
                 />
                 <Input 
                   label="Last Name *" 
                   required
                   value={formData.authorLastName}
                   onChange={e => setFormData({...formData, authorLastName: e.target.value})}
                   title="Enter author's last name"
                   className="bg-white/60 text-slate-800"
                 />
               </div>
            </div>
          </div>

          <div className="pt-6">
            <label className="text-xs uppercase tracking-widest text-slate-500 font-bold mb-4 block">Project Logo</label>
            <div className="flex items-center gap-6 p-4 rounded-3xl border border-white/50 bg-white/30 shadow-inner">
              <div className="w-24 h-24 bg-white/80 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm border border-white/60 shrink-0">
                {logo ? (
                    <img src={logo} alt="Logo" className="w-full h-full object-contain p-2" /> 
                ) : (
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-500 font-medium mb-3">Upload a high-res PNG (Transparent background recommended).</p>
                <label className="inline-flex cursor-pointer" title="Click to select logo image">
                   <span className="bg-white hover:bg-vision-soft text-slate-700 border border-slate-200 hover:border-vision-primary shadow-sm px-6 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2">
                      <Upload className="w-4 h-4" /> Choose File
                   </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-8 border-t border-white/40">
            <Button type="submit" disabled={loading} className="w-full md:w-auto px-10 shadow-lg shadow-vision-primary/20" title="Create project and configure areas">
              {loading ? 'Creating...' : 'Continue to Areas'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProject;
