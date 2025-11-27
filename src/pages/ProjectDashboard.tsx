
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { CATEGORIES } from '../types';
import Button from '../components/ui/Button';
import { AppLogo } from '../components/ui/AppLogo';
import Input from '../components/ui/Input';
import { FileText, PlusCircle, Printer, Home, Trash, Link as LinkIcon, Edit, Image as ImageIcon, Layers, Settings, Upload, X, Ruler, Search, Filter, ChevronDown, FolderOpen, HardDrive } from 'lucide-react';
import { clsx } from 'clsx';
import { fileToBase64 } from '../utils/storage';

const ProjectDashboard: React.FC = () => {
  const { projectId, categoryId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentProject, loadProject, addItem, deleteItem, addSubArea, updateProject, saveProjectAsFile } = useProject();
  
  const [newAreaName, setNewAreaName] = useState('');
  const [isAddingArea, setIsAddingArea] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterArea, setFilterArea] = useState('All');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsData, setSettingsData] = useState({
    name: '',
    location: '',
    area: '',
    slogan: '',
    authorFirstName: '',
    authorLastName: '',
    logo: '',
    units: 'Metric'
  });

  // Force load project whenever projectId changes in URL
  useEffect(() => {
    if (projectId) {
        // Always attempt to load if the IDs don't match, or if no project is loaded
        if (!currentProject || currentProject.id !== projectId) {
            loadProject(projectId);
        }
    }
  }, [projectId, currentProject, loadProject]);

  useEffect(() => {
    if (location.state) {
        const s = location.state as any;
        if (s.searchQuery !== undefined) setSearchQuery(s.searchQuery);
        if (s.filterStatus !== undefined) setFilterStatus(s.filterStatus);
        if (s.filterArea !== undefined) setFilterArea(s.filterArea);
    } else {
        setSearchQuery('');
        setFilterStatus('All');
        setFilterArea('All');
    }
  }, [categoryId, location.state, projectId]); // Added projectId to dependencies

  const openSettings = () => {
    if (!currentProject) return;
    setSettingsData({
      name: currentProject.name,
      location: currentProject.location || '',
      area: currentProject.area || '',
      slogan: currentProject.slogan || '',
      authorFirstName: currentProject.authorFirstName,
      authorLastName: currentProject.authorLastName,
      logo: currentProject.logo || '',
      units: currentProject.settings?.units || 'Metric'
    });
    setIsSettingsOpen(true);
  };

  const handleSettingsSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject) return;
    const { units, ...rootProps } = settingsData;
    updateProject({
      ...currentProject,
      ...rootProps,
      settings: {
        ...(currentProject.settings || { language: 'EN' }),
        units: units as 'Metric' | 'Imperial'
      },
      updatedAt: new Date().toISOString()
    });
    setIsSettingsOpen(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const base64 = await fileToBase64(e.target.files[0]);
        setSettingsData(prev => ({ ...prev, logo: base64 }));
      } catch(e) {
        alert("Failed to upload logo");
      }
    }
  };

  const baseItems = useMemo(() => {
    if (!currentProject) return [];
    if (categoryId === 'all') {
      const groupedMap = new Map<string, any>();
      currentProject.items.forEach(item => {
        if (!groupedMap.has(item.code)) {
          groupedMap.set(item.code, {
            ...item,
            _consolidated: true,
            _areas: [item.subArea || 'General'],
            _totalQuantity: item.quantity
          });
        } else {
          const existing = groupedMap.get(item.code);
          const areaName = item.subArea || 'General';
          if (!existing._areas.includes(areaName)) {
            existing._areas.push(areaName);
          }
          existing._totalQuantity += item.quantity;
        }
      });
      return Array.from(groupedMap.values()).sort((a, b) => a.code.localeCompare(b.code));
    } 
    if (categoryId) {
      return currentProject.items.filter(i => i.categoryId === categoryId);
    }
    return currentProject.items;
  }, [currentProject, categoryId]);

  const filteredItems = useMemo(() => {
    let items = baseItems;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(i => 
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }
    if (filterStatus !== 'All') {
      items = items.filter(i => (i.status || 'Pending') === filterStatus);
    }
    if (filterArea !== 'All') {
      items = items.filter(i => {
        if ((i as any)._consolidated) {
          return (i as any)._areas.includes(filterArea);
        }
        return (i.subArea || 'General') === filterArea;
      });
    }
    return items;
  }, [baseItems, searchQuery, filterStatus, filterArea]);

  if (!currentProject || currentProject.id !== projectId) {
    return (
      <div className="flex items-center justify-center h-screen bg-vision-bg">
        <div className="text-vision-primary font-bold text-xl animate-pulse">Loading Project...</div>
      </div>
    );
  }

  const handleAddItem = (catId: string) => {
    try {
      const newItem = addItem(catId);
      navigate(`/project/${projectId}/item/${newItem.id}`, {
          state: {
              returnPath: location.pathname,
              searchQuery,
              filterStatus,
              filterArea
          }
      });
    } catch (e) { }
  };

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAreaName.trim()) {
      addSubArea(newAreaName.trim());
      setNewAreaName('');
      setIsAddingArea(false);
    }
  };

  const isAllView = categoryId === 'all';

  return (
    // CRITICAL: key={projectId} forces the component to remount when the project changes.
    // This ensures all state (search, filters, etc.) is reset and fresh data is loaded.
    <div key={projectId} className="flex h-screen overflow-hidden font-sans relative bg-transparent">
      
      {/* Backgrounds */}
      <div className="fixed -bottom-20 -right-20 w-[600px] h-[600px] pointer-events-none z-0 opacity-[0.05] transform rotate-12 animate-slow-pulse">
        <AppLogo className="w-full h-full" />
      </div>
      <div className="fixed top-20 left-20 w-[400px] h-[400px] pointer-events-none z-0 opacity-[0.03] transform -rotate-12 blur-3xl animate-wave-slow">
        <AppLogo className="w-full h-full text-vision-primary" />
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-[20px] z-[60] flex items-center justify-center p-4 animate-in fade-in duration-300">
             <div className="glass-panel p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto relative border border-white/60 shadow-dreamy bg-white/70">
            <div className="flex justify-between items-center mb-8 border-b border-white/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-vision-soft to-vision-primary rounded-xl text-white shadow-md">
                  <Settings className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-serif text-slate-800">Settings</h2>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-full">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSettingsSave} className="space-y-6">
              <div className="flex items-start gap-6 p-4 rounded-2xl bg-white/50 border border-white/60 shadow-inner">
                <div className="w-24 h-24 bg-white rounded-xl flex items-center justify-center overflow-hidden shrink-0 border border-slate-200 shadow-sm">
                  {settingsData.logo ? (
                    <img src={settingsData.logo} alt="Logo" className="w-full h-full object-contain p-2" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-2 block">Logo</label>
                  <div className="flex gap-2">
                    <label className="cursor-pointer bg-white hover:bg-vision-soft text-slate-700 px-4 py-2 rounded-full text-xs font-bold transition-all border border-slate-200 inline-flex items-center gap-2 shadow-sm hover:shadow-md">
                      <Upload className="w-3 h-3" />
                      Upload
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                    </label>
                    {settingsData.logo && (
                      <button 
                        type="button"
                        onClick={() => setSettingsData(prev => ({ ...prev, logo: '' }))}
                        className="bg-red-50 text-red-600 px-4 py-2 rounded-full text-xs font-bold hover:bg-red-100 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input label="Project Name" value={settingsData.name} onChange={e => setSettingsData({...settingsData, name: e.target.value})} required />
                <Input label="Slogan" value={settingsData.slogan} onChange={e => setSettingsData({...settingsData, slogan: e.target.value})} />
                <Input label="Location" value={settingsData.location} onChange={e => setSettingsData({...settingsData, location: e.target.value})} />
                <Input label="Area / Scope" value={settingsData.area} onChange={e => setSettingsData({...settingsData, area: e.target.value})} />
                <Input label="Author First Name" value={settingsData.authorFirstName} onChange={e => setSettingsData({...settingsData, authorFirstName: e.target.value})} required />
                <Input label="Author Last Name" value={settingsData.authorLastName} onChange={e => setSettingsData({...settingsData, authorLastName: e.target.value})} required />
              </div>

              <div className="flex justify-end pt-6 border-t border-white/50 gap-4">
                 <Button type="button" variant="ghost" onClick={() => setIsSettingsOpen(false)}>Cancel</Button>
                 <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-80 m-6 mb-6 glass-panel flex flex-col z-20 overflow-visible shadow-dreamy border border-white/60">
        <div className="p-8 relative group border-b border-white/30 bg-white/30 backdrop-blur-md shrink-0">
          <button 
            onClick={openSettings}
            className="absolute top-4 right-4 text-slate-400 hover:text-vision-primary transition-colors p-2 bg-white/40 rounded-full hover:bg-white shadow-sm"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          <div className="mb-6 flex justify-center mt-2">
             <div className="h-24 w-24 bg-white/70 rounded-[1.5rem] flex items-center justify-center shadow-[inset_4px_4px_10px_rgba(203,213,225,0.4),inset_-4px_-4px_10px_#ffffff] border border-white overflow-hidden p-3 transform transition-transform group-hover:scale-105 duration-500">
                 {currentProject.logo ? (
                    <img src={currentProject.logo} alt="Logo" className="h-full w-full object-contain drop-shadow-sm" />
                 ) : (
                    <ImageIcon className="w-8 h-8 text-slate-200" />
                 )}
             </div>
          </div>

          <div className="text-center">
            <h1 className="text-xl font-serif text-slate-800 truncate font-bold">{currentProject.name}</h1>
            <p className="text-[10px] text-slate-400 mt-2 uppercase tracking-[0.2em] font-bold">{currentProject.location || 'Setup Location'}</p>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-6 space-y-4 px-4 custom-scrollbar bg-transparent">
          
          <Link 
            to={`/project/${projectId}`}
            className={clsx(
              "block px-5 py-3.5 text-sm rounded-2xl transition-all font-bold shadow-sm backdrop-blur-md border",
              !categoryId 
                ? "bg-gradient-to-r from-vision-soft via-vision-soft to-vision-mint/30 text-slate-800 border-vision-primary/30 shadow-[0_6px_16px_rgba(6,182,212,0.2)]" 
                : "bg-white/20 border-transparent text-slate-500 hover:bg-white/40 hover:text-vision-primary hover:border-vision-primary/20"
            )}
          >
            Overview
          </Link>
          
          <hr className="border-white/40 my-4" />

          {/* Categories */}
          <div className="px-1">
             <div className="px-2 mb-2 flex items-center gap-2">
                <FolderOpen className="w-3 h-3 text-slate-400" />
                <label className="text-[10px] uppercase text-slate-400 tracking-widest font-black">Category</label>
             </div>
             <div className="relative group">
                <select 
                  value={categoryId || 'all'}
                  onChange={(e) => navigate(`/project/${projectId}/category/${e.target.value}`)}
                  className="glass-input w-full h-12 appearance-none cursor-pointer pl-4 pr-10 text-sm font-bold text-slate-700 bg-white/40 hover:bg-white/60 focus:bg-white/80 transition-colors border-white/50"
                >
                  <option value="all">All Specifications ({currentProject.items.length})</option>
                  <option disabled>────────────────────</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                       {cat.name} ({currentProject.items.filter(i => i.categoryId === cat.id).length})
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-vision-primary transition-colors">
                  <ChevronDown className="w-4 h-4" />
                </div>
             </div>
          </div>

          {/* Area Filter */}
          <div className="px-1 mt-4">
             <div className="px-2 mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <Layers className="w-3 h-3 text-slate-400" />
                   <label className="text-[10px] uppercase text-slate-400 tracking-widest font-black">Area Filter</label>
                </div>
                <div className="flex gap-1">
                    <button onClick={() => navigate(`/project/${projectId}/setup-areas`)} className="text-slate-400 hover:text-vision-primary p-1 rounded-full hover:bg-white/50 transition-colors">
                      <Edit className="w-3 h-3" />
                    </button>
                    <button onClick={() => setIsAddingArea(!isAddingArea)} className="text-slate-400 hover:text-vision-primary p-1 rounded-full hover:bg-white/50 transition-colors">
                      <PlusCircle className="w-3 h-3" />
                    </button>
                </div>
             </div>

             {isAddingArea && (
                <form onSubmit={handleAddArea} className="mb-2 animate-in slide-in-from-top-2">
                  <div className="flex gap-2 p-1 bg-white/60 rounded-xl border border-white shadow-inner">
                    <input 
                      autoFocus
                      className="w-full text-xs bg-transparent px-2 py-1 outline-none text-slate-700 placeholder:text-slate-400 font-medium"
                      placeholder="New Area Name..."
                      value={newAreaName}
                      onChange={(e) => setNewAreaName(e.target.value)}
                    />
                    <button type="submit" className="bg-vision-primary text-white rounded-lg px-2 text-[10px] font-bold shadow-sm">OK</button>
                  </div>
                </form>
             )}

             <div className="relative group">
                <select 
                  value={filterArea}
                  onChange={(e) => setFilterArea(e.target.value)}
                  className="glass-input w-full h-12 appearance-none cursor-pointer pl-4 pr-10 text-sm font-bold text-slate-700 bg-white/40 hover:bg-white/60 focus:bg-white/80 transition-colors border-white/50"
                >
                  <option value="All">All Areas</option>
                  <option value="General">General</option>
                  <option disabled>────────────────────</option>
                  {currentProject.subAreas.map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-vision-primary transition-colors">
                  <ChevronDown className="w-4 h-4" />
                </div>
             </div>
          </div>
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/30 space-y-3 bg-white/30 backdrop-blur-lg shrink-0">
          <Button variant="secondary" className="w-full justify-start text-xs h-10 bg-white/60 hover:bg-white/90 border-white/60 hover:border-white" onClick={() => navigate(`/project/${projectId}/export`)}>
            <Printer className="w-4 h-4 mr-2 opacity-70" /> Spec Book
          </Button>
          
          <Button variant="secondary" className="w-full justify-start text-xs h-10 bg-white/60 hover:bg-white/90 border-white/60 hover:border-white px-3" onClick={saveProjectAsFile}>
              <HardDrive className="w-4 h-4 opacity-70 mr-2" /> Backup
          </Button>

          <Button variant="ghost" className="w-full justify-start text-xs h-8 text-slate-400 hover:text-vision-primary" onClick={() => navigate('/')}>
            <Home className="w-3 h-3 mr-2" /> Main Menu
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative z-10 m-6 ml-0 glass-panel shadow-dreamy bg-white/60 backdrop-blur-[60px] border border-white/40">
        
        <header className="bg-white/40 backdrop-blur-xl border-b border-white/40 z-10 sticky top-0 shadow-sm flex flex-col">
           <div className="flex justify-between items-center p-8 pb-4">
              <div>
                <h2 className="text-3xl text-slate-800 font-serif font-bold tracking-tight drop-shadow-sm bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600">
                  {isAllView ? "All Specifications" : (categoryId ? CATEGORIES.find(c => c.id === categoryId)?.name : "Project Overview")}
                </h2>
                <div className="flex gap-2.5 mt-2 items-center">
                   <div className="h-2 w-2 rounded-full bg-vision-primary shadow-[0_0_10px_rgba(6,182,212,0.8)] animate-pulse"></div>
                   <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                     {filteredItems.length} {filteredItems.length === 1 ? 'Item' : 'Items'} Showing 
                     {filteredItems.length !== baseItems.length && <span className="text-slate-400 font-medium normal-case tracking-normal ml-1"> (Filtered from {baseItems.length})</span>}
                   </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                  {/* Logos */}
                  <div className="flex items-center gap-3 px-3 py-1.5 bg-white/40 rounded-full border border-white/50 shadow-sm backdrop-blur-md hover:bg-white/60 transition-colors">
                      <AppLogo className="w-8 h-8 drop-shadow-sm" />
                      {currentProject.logo && (
                          <>
                            <div className="h-6 w-px bg-slate-300/50"></div>
                            <img src={currentProject.logo} alt="Project Logo" className="h-8 w-auto max-w-[100px] object-contain" />
                          </>
                      )}
                  </div>

                  {categoryId && !isAllView && (
                    <Button onClick={() => handleAddItem(categoryId)} className="shadow-lg shadow-vision-primary/20 hover:shadow-vision-primary/40 transition-shadow">
                      <PlusCircle className="w-5 h-5" />
                      New Spec
                    </Button>
                  )}
              </div>
           </div>

           {/* Filter Bar (No changes) */}
           <div className="px-8 pb-6 flex flex-col md:flex-row gap-4 items-center">
              <div className="relative w-full md:w-auto md:flex-1 max-w-md">
                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                 <input 
                    className="pl-9 glass-input h-10 py-0 text-sm w-full bg-white/40 focus:bg-white/70 transition-colors placeholder:text-slate-400 font-medium" 
                    placeholder="Search by code, name, or description..." 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                 />
              </div>
              <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                 <div className="relative">
                     <select 
                        className={`glass-input h-10 py-0 pl-3 pr-8 text-xs min-w-[130px] appearance-none cursor-pointer font-bold transition-all ${
                            filterStatus !== 'All' 
                            ? 'bg-vision-primary text-white border-vision-primary shadow-md' 
                            : 'bg-white/40 text-slate-600 hover:bg-white/60'
                        }`}
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                     >
                        <option value="All">All Status</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Cancelled">Cancelled</option>
                     </select>
                     <Filter className={`w-3 h-3 absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none ${filterStatus !== 'All' ? 'text-white' : 'text-slate-400'}`} />
                 </div>
                 
                 <div className="relative">
                     <select 
                        className={`glass-input h-10 py-0 pl-3 pr-8 text-xs min-w-[130px] appearance-none cursor-pointer font-bold transition-all ${
                            filterArea !== 'All' 
                            ? 'bg-vision-primary text-white border-vision-primary shadow-md' 
                            : 'bg-white/40 text-slate-600 hover:bg-white/60'
                        }`}
                        value={filterArea}
                        onChange={e => setFilterArea(e.target.value)}
                     >
                        <option value="All">All Areas</option>
                        <option value="General">General</option>
                        {currentProject.subAreas.map(a => <option key={a} value={a}>{a}</option>)}
                     </select>
                     <Layers className={`w-3 h-3 absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none ${filterArea !== 'All' ? 'text-white' : 'text-slate-400'}`} />
                 </div>
                 
                 {(searchQuery || filterStatus !== 'All' || filterArea !== 'All') && (
                     <Button 
                        variant="ghost" 
                        onClick={() => {setSearchQuery(''); setFilterStatus('All'); setFilterArea('All')}} 
                        className="h-10 w-10 p-0 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-50"
                     >
                        <X className="w-4 h-4" />
                     </Button>
                 )}
              </div>
           </div>
        </header>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-8 relative custom-scrollbar bg-gradient-to-b from-white/10 to-transparent">
           {filteredItems.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center text-slate-400">
               <div className="p-10 bg-white/40 rounded-full mb-6 shadow-[inset_10px_10px_20px_rgba(203,213,225,0.2),inset_-10px_-10px_20px_#ffffff] border border-white/60">
                   {searchQuery || filterStatus !== 'All' || filterArea !== 'All' ? (
                      <Search className="w-16 h-16 opacity-30 text-vision-primary" />
                   ) : (
                      <FileText className="w-16 h-16 opacity-30 text-vision-primary" />
                   )}
               </div>
               <p className="text-xl font-bold tracking-wide text-slate-500">
                  {searchQuery || filterStatus !== 'All' || filterArea !== 'All' ? 'No matches found.' : 'No items yet.'}
               </p>
               {categoryId && !isAllView && !searchQuery && filterStatus === 'All' && filterArea === 'All' && <p className="text-sm mt-2 opacity-60 font-medium">Click "New Spec" to add an item.</p>}
             </div>
           ) : (
             <div className="flex flex-col gap-5 pb-20">
                <div className="hidden md:flex items-center gap-6 px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-white/40 rounded-2xl mb-2 backdrop-blur-md border border-white/40 shadow-sm">
                    <div className="w-16 text-center">Preview</div>
                    <div className="w-32">Code</div>
                    <div className="flex-1">Description</div>
                    <div className="w-24 text-center">Status</div>
                    <div className="w-24 text-right">Qty</div>
                    <div className="w-10"></div>
                </div>

               {filteredItems.map(item => (
                 <div 
                   key={item.id} 
                   onClick={() => navigate(`/project/${projectId}/item/${item.id}`, {
                       state: {
                           returnPath: location.pathname,
                           searchQuery,
                           filterStatus,
                           filterArea
                       }
                   })}
                   className="group flex flex-col md:flex-row items-center gap-6 glass-card p-5 cursor-pointer transition-all duration-300 border border-white/50 shadow-sm hover:shadow-xl hover:bg-white/90 hover:scale-[1.01] hover:border-vision-primary/30"
                 >
                    {/* Image */}
                    <div className="w-20 h-20 shrink-0 bg-white/70 rounded-full flex items-center justify-center overflow-hidden relative shadow-[0_0_15px_rgba(6,182,212,0.2)] border-[3px] border-vision-primary/30 transition-transform group-hover:scale-105 duration-300 group-hover:border-vision-primary/50 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                       {item.images[0] ? (
                         <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                       ) : (
                         <ImageIcon className="w-8 h-8 text-slate-200" />
                       )}
                       {item.relatedItemIds && item.relatedItemIds.length > 0 && (
                          <div className="absolute bottom-1 right-1 bg-vision-primary text-white p-1 rounded-md shadow-sm">
                             <LinkIcon className="w-3 h-3" />
                          </div>
                       )}
                    </div>

                    {/* Code & Area */}
                    <div className="w-full md:w-32 shrink-0 flex flex-row md:flex-col justify-between md:justify-center items-center md:items-start">
                       <span className="font-mono font-bold text-lg text-slate-700 tracking-tight">{item.code}</span>
                       {!isAllView && (
                           <span className="text-[10px] font-bold uppercase text-slate-500 mt-1.5 px-2.5 py-0.5 bg-white/60 rounded-lg shadow-sm border border-white/50">{item.subArea || 'General'}</span>
                       )}
                    </div>

                    {/* Name & Description */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center w-full text-center md:text-left">
                       <span className="font-bold text-lg text-slate-800 truncate w-full group-hover:text-vision-primary transition-colors duration-300 font-serif">{item.name}</span>
                       <span className="text-xs text-slate-500 truncate mt-1 font-medium">{CATEGORIES.find(c => c.id === item.categoryId)?.name}</span>
                       <div className="text-[10px] text-slate-400 font-medium mt-1">
                          {item.lastChangeType ? `Rev: ${item.lastChangeType}` : `Modified: ${new Date(item.updatedAt).toLocaleDateString()}`}
                       </div>
                       
                       <div className="mt-2 flex flex-wrap gap-2 justify-center md:justify-start">
                          {(item.width || item.height || item.depth || item.diameter) && (
                             <div className="flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-100/50 px-2 py-0.5 rounded-md border border-slate-200/50">
                                <Ruler className="w-3 h-3 text-slate-400" />
                                <span className="font-mono">
                                   {[
                                      item.width ? `W:${item.width}` : '',
                                      item.depth ? `D:${item.depth}` : '',
                                      item.height ? `H:${item.height}` : '',
                                      item.diameter ? `Ø:${item.diameter}` : ''
                                   ].filter(Boolean).join(' ')}
                                </span>
                             </div>
                          )}
                          {(item.brand || item.model) && (
                             <div className="text-[10px] font-medium text-slate-500 bg-slate-100/50 px-2 py-0.5 rounded-md border border-slate-200/50 truncate max-w-[150px]">
                                {[item.brand, item.model].filter(Boolean).join(' • ')}
                             </div>
                          )}
                       </div>

                       {isAllView && (item as any)._areas && (
                         <div className="mt-2.5 flex flex-wrap gap-1.5 justify-center md:justify-start">
                            {(item as any)._areas.map((area: string) => (
                                <span key={area} className="text-[9px] font-bold uppercase bg-vision-soft text-black px-2 py-0.5 rounded-md border border-vision-primary/10 shadow-sm">
                                  {area}
                                </span>
                            ))}
                         </div>
                       )}
                    </div>

                    {/* Status */}
                    <div className="hidden md:flex w-24 shrink-0 justify-center">
                       {item.status === 'Approved' && (
                          <span className="bg-green-50 text-green-700 border border-green-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase shadow-sm flex items-center gap-1">
                             <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Appr.
                          </span>
                       )}
                       {item.status === 'Cancelled' && (
                          <span className="bg-red-50 text-red-600 border border-red-100 px-3 py-1 rounded-full text-[10px] font-bold uppercase shadow-sm">Canc.</span>
                       )}
                       {(!item.status || item.status === 'Pending') && (
                          <div className="w-2.5 h-2.5 rounded-full bg-slate-200 shadow-inner border border-slate-300"></div>
                       )}
                    </div>

                    {/* Amount */}
                    <div className="hidden md:block w-24 shrink-0 text-right">
                       <span className="font-bold text-xl text-slate-700">
                          {isAllView ? (item as any)._totalQuantity : item.quantity}
                       </span>
                       <span className="text-xs font-bold text-slate-400 ml-1">{item.unit}</span>
                    </div>

                    {/* Actions */}
                    <div className="absolute top-4 right-4 md:static md:w-10 md:shrink-0 md:flex md:justify-end">
                       {!isAllView && (
                           <button 
                             onClick={(e) => {
                               e.stopPropagation();
                               if(confirm('Permanently remove this specification?')) deleteItem(item.id);
                             }}
                             className="text-slate-300 hover:text-red-500 p-2.5 transition-all hover:bg-white/80 rounded-full md:opacity-0 group-hover:opacity-100 shadow-sm hover:shadow-md hover:scale-110"
                           >
                             <Trash className="w-4 h-4" />
                           </button>
                       )}
                    </div>
                 </div>
               ))}
             </div>
           )}
        </div>
      </main>
    </div>
  );
};

export default ProjectDashboard;
