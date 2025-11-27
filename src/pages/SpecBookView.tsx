
import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { CATEGORIES, Item, Project } from '../types';
import Button from '../components/ui/Button';
import { ArrowLeft, Printer, FileSpreadsheet, X, Check, Link as LinkIcon, Scissors, Download, Loader2, FileText, Layers, ChevronDown, Armchair, Lightbulb, Tv, Image as ImageIcon, GalleryVertical, Palette } from 'lucide-react';
import { exportToExcel } from '../utils/export';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker to CDN matching the version in importmap
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs`;

// --- CUSTOM ICONS ---
const IsometricTableIcon = ({ className, size, strokeWidth }: { className?: string, size?: number, strokeWidth?: number }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth={strokeWidth || 1} 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
    width={size || 24}
    height={size || 24}
  >
    {/* Table Top */}
    <path d="M3 8L12 4L21 8L12 12L3 8Z" />
    {/* Table Edge/Thickness */}
    <path d="M3 8V10L12 14L21 10V8" />
    {/* Legs */}
    <path d="M4 10V18" />
    <path d="M20 10V18" />
    <path d="M12 14V18" />
  </svg>
);

// Helper to get image dimensions
const getImageDims = (base64: string): Promise<{ w: number; h: number; ratio: number }> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.width, h: img.height, ratio: img.width / img.height });
    };
    img.onerror = () => resolve({ w: 1, h: 1, ratio: 1 }); // Fallback
    img.src = base64;
  });
};

// --- SORTING HELPER ---
const sortItemsByCategory = (items: Item[]) => {
  return [...items].sort((a, b) => {
    const catIndexA = CATEGORIES.findIndex(c => c.id === a.categoryId);
    const catIndexB = CATEGORIES.findIndex(c => c.id === b.categoryId);
    
    // If different categories, sort by category index (respecting CATEGORIES order)
    if (catIndexA !== catIndexB) {
      // Handle cases where category might not be found (shouldn't happen but safe to have)
      if (catIndexA === -1) return 1;
      if (catIndexB === -1) return -1;
      return catIndexA - catIndexB;
    }
    
    // If same category, sort by code
    return a.code.localeCompare(b.code);
  });
};

// --- PDF VIEWER COMPONENTS ---
const PdfPageRenderer: React.FC<{ pdf: any; pageNum: number; id?: string; itemId?: string }> = ({ pdf, pageNum, id, itemId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!pdf || !canvasRef.current || rendered) return;
    
    const renderPage = async () => {
        try {
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 2.0 });
            
            const canvas = canvasRef.current;
            if (canvas) {
                const context = canvas.getContext('2d');
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                const renderContext = {
                    canvasContext: context,
                    viewport: viewport,
                };
                await page.render(renderContext).promise;
                setRendered(true);
            }
        } catch (e) {
            console.error("Error rendering PDF page", e);
        }
    };

    renderPage();
  }, [pdf, pageNum, rendered]);

  return (
      <div 
        id={id} 
        data-item-id={itemId}
        className="w-[215.9mm] h-[279.4mm] relative bg-white flex items-center justify-center page-break shadow-none mx-auto mb-8 print:mb-0 overflow-hidden"
      >
         <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />
      </div>
  );
};

interface PdfViewerProps {
  base64: string;
  id?: string;
  itemId?: string;
}

const PdfDocumentViewer: React.FC<PdfViewerProps> = ({ base64, id, itemId }) => {
    const [pdfDoc, setPdfDoc] = useState<any>(null);
    const [numPages, setNumPages] = useState(0);

    useEffect(() => {
        const loadPdf = async () => {
            try {
                const loadingTask = pdfjsLib.getDocument(base64);
                const pdf = await loadingTask.promise;
                setPdfDoc(pdf);
                setNumPages(pdf.numPages);
            } catch (e) {
                console.error("Error loading PDF doc", e);
            }
        };
        loadPdf();
    }, [base64]);

    if (!pdfDoc) return <div id={id} className="w-[215.9mm] h-[279.4mm] bg-gray-100 flex items-center justify-center text-black font-black">Loading PDF...</div>;

    return (
        <div id={id}>
            {Array.from({ length: numPages }).map((_, i) => (
                <PdfPageRenderer 
                    key={i} 
                    pdf={pdfDoc} 
                    pageNum={i + 1} 
                    id={`${id}-page-${i}`} 
                    itemId={itemId} 
                />
            ))}
        </div>
    );
};

// --- PAGE COMPONENTS (EXPORT ONLY) ---
const ProjectCoverPage: React.FC<{ project: Project; id?: string }> = ({ project, id }) => (
  <div id={id} className="w-[215.9mm] h-[279.4mm] relative p-[20mm] flex flex-col border border-black page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
    <div className="absolute inset-[10mm] border-4 border-brand-cyan pointer-events-none"></div>
    <div className="absolute inset-[12mm] border border-brand-cyan pointer-events-none"></div>
    
    <div className="flex-1 flex flex-col items-center justify-center text-center z-10">
      {project.logo && (
        <img src={project.logo} alt="Project Logo" className="h-40 object-contain mb-16" />
      )}
      
      <h1 className="text-6xl font-serif font-black text-black mb-6 tracking-tighter leading-tight">{project.name}</h1>
      {project.slogan && <div className="text-xl text-black font-bold italic mb-12 uppercase tracking-widest">{project.slogan}</div>}
      
      <div className="w-32 h-2 bg-brand-cyan mb-16"></div>
      
      <div className="text-2xl uppercase tracking-[0.3em] text-black font-black mb-4">FF&E Specifications</div>
      <div className="text-black font-bold">{new Date().toLocaleDateString()}</div>
    </div>
    
    <div className="text-center text-sm uppercase tracking-[0.2em] text-black font-black z-10">
      {project.location} {project.area ? `• ${project.area}` : ''}
    </div>
  </div>
);

const GeneralIndexPage: React.FC<{ items: Item[]; id?: string }> = ({ items, id }) => {
  let currentCatId = '';

  return (
    <div id={id} className="w-[215.9mm] h-[279.4mm] relative p-[20mm] flex flex-col page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
      <h2 className="text-3xl font-serif font-black text-center mb-12 border-b-4 border-brand-cyan pb-6 uppercase tracking-widest text-black">General Index</h2>
      <div className="flex-1 overflow-hidden relative">
        <table className="w-full text-sm text-left table-fixed">
          <thead>
            <tr className="border-b-2 border-brand-cyan">
              <th className="py-3 font-serif font-black text-black text-lg w-[20%]">Code</th>
              <th className="py-3 font-serif font-black text-black text-lg w-[40%]">Item Name</th>
              <th className="py-3 font-serif font-black text-black text-lg w-[20%]">Area</th>
              <th className="py-3 font-serif font-black text-black text-lg text-right w-[10%]">Qty</th>
              <th className="py-3 font-serif font-black text-black text-lg pl-6 w-[10%]">Cat</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isNewCat = item.categoryId !== currentCatId;
              if (isNewCat) currentCatId = item.categoryId;
              const catName = CATEGORIES.find(c => c.id === item.categoryId)?.name || 'Other';

              return (
                <React.Fragment key={item.id}>
                    {isNewCat && (
                        <tr className="bg-gray-200 print:bg-gray-200 border-b border-black">
                            <td colSpan={5} className="py-1 px-2 font-black text-black uppercase tracking-widest text-xs">
                                {catName}
                            </td>
                        </tr>
                    )}
                    <tr className="border-b border-black">
                      <td className="py-2 font-black text-black truncate">{item.code}</td>
                      <td className="py-2 font-bold text-black truncate pr-2">{item.name}</td>
                      <td className="py-2 font-bold text-black uppercase text-xs truncate">{item.subArea || '-'}</td>
                      <td className="py-2 text-right font-bold text-black truncate">{item.quantity} {item.unit}</td>
                      <td className="py-2 pl-6 text-black font-bold text-xs uppercase tracking-wider truncate">{CATEGORIES.find(c => c.id === item.categoryId)?.code}</td>
                    </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AreaCoverPage: React.FC<{ areaName: string; id?: string }> = ({ areaName, id }) => (
  <div id={id} data-area={areaName} className="w-[215.9mm] h-[279.4mm] relative p-[20mm] flex flex-col items-center justify-center page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
    <div className="absolute inset-[15mm] border-8 border-double border-brand-cyan pointer-events-none"></div>
    <div className="text-xl uppercase tracking-[0.4em] text-black font-black mb-4">Area Specification</div>
    <h2 className="text-5xl font-serif font-black text-black mb-8 uppercase tracking-widest text-center border-b-4 border-black pb-4">{areaName}</h2>
  </div>
);

const AreaIndexPage: React.FC<{ areaName: string; items: Item[]; id?: string }> = ({ areaName, items, id }) => {
  let currentCatId = '';
  
  return (
    <div id={id} data-area={areaName} className="w-[215.9mm] h-[279.4mm] relative p-[20mm] flex flex-col page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
      <h2 className="text-2xl font-serif font-black text-left mb-8 border-b-4 border-brand-cyan pb-2 uppercase tracking-widest text-black flex justify-between">
          <span>Index: {areaName}</span>
          <span className="text-sm text-black">{items.length} Items</span>
      </h2>
      <div className="flex-1 overflow-hidden relative">
        <table className="w-full text-sm text-left table-fixed">
          <thead>
            <tr className="border-b-2 border-brand-cyan">
              <th className="py-2 font-serif font-black text-black text-base w-[20%]">Code</th>
              <th className="py-2 font-serif font-black text-black text-base w-[50%]">Item Name</th>
              <th className="py-2 font-serif font-black text-black text-base text-right w-[15%]">Qty</th>
              <th className="py-2 font-serif font-black text-black text-base pl-6 w-[15%]">Category</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
               const isNewCat = item.categoryId !== currentCatId;
               if (isNewCat) currentCatId = item.categoryId;
               const catName = CATEGORIES.find(c => c.id === item.categoryId)?.name || 'Other';
               
               return (
                <React.Fragment key={item.id}>
                    {isNewCat && (
                        <tr className="bg-gray-200 print:bg-gray-200 border-b border-black">
                            <td colSpan={4} className="py-1 px-2 font-black text-black uppercase tracking-widest text-xs">
                                {catName}
                            </td>
                        </tr>
                    )}
                    <tr className="border-b border-black">
                      <td className="py-3 font-black text-black truncate">{item.code}</td>
                      <td className="py-3 font-bold text-black truncate pr-2">{item.name}</td>
                      <td className="py-3 text-right font-bold text-black truncate">{item.quantity} {item.unit}</td>
                      <td className="py-3 pl-6 text-black font-bold text-xs uppercase tracking-wider truncate">{CATEGORIES.find(c => c.id === item.categoryId)?.name}</td>
                    </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AreaUpholsteryGridPage: React.FC<{ areaName: string; upholsteries: any[]; pageIndex: number; totalPages: number; id?: string }> = ({ areaName, upholsteries, pageIndex, totalPages, id }) => (
  <div id={id} data-area={areaName} className="w-[215.9mm] h-[279.4mm] relative p-[15mm] flex flex-col page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
    {/* External Frame Only */}
    <div className="absolute inset-[10mm] border-2 border-black pointer-events-none"></div>

    <h2 className="text-2xl font-serif font-black text-left mb-6 border-b-4 border-black pb-2 uppercase tracking-widest text-black flex justify-between items-end">
        <span>Upholstery Schedule: {areaName}</span>
        <span className="text-xs text-black font-sans font-bold uppercase tracking-wider">Sheet {pageIndex + 1} / {totalPages}</span>
    </h2>
    
    <div className="flex-1 grid grid-cols-3 grid-rows-4 gap-x-8 gap-y-6">
        {upholsteries.map((u, idx) => (
            <div key={idx} className="flex flex-col h-full overflow-hidden relative group">
                <div className="w-full h-40 bg-gray-100 mb-2 relative shrink-0 overflow-hidden flex items-center justify-center">
                    {u.image ? (
                        <img src={u.image} className="w-full h-full object-cover" alt="Material" />
                    ) : (
                         <div className="flex flex-col items-center justify-center text-gray-300 w-full h-full border border-dashed border-gray-300">
                            <Layers className="w-6 h-6 mb-1 text-black" />
                            <span className="text-[8px] font-black uppercase text-black">No Image</span>
                         </div>
                    )}
                    
                    {u.relatedCodes && (
                        <div className="absolute inset-0 flex items-center justify-center p-1 pointer-events-none">
                             <div className="bg-white/90 border-2 border-black px-2 py-1 shadow-sm max-w-[90%]">
                                <div className="text-[10px] font-black text-black uppercase tracking-widest text-center leading-tight break-words whitespace-pre-wrap">
                                    {u.relatedCodes.join(', ')}
                                </div>
                             </div>
                        </div>
                    )}
                </div>
                <div className="text-[9px] flex flex-col shrink-0 px-1">
                    <div className="font-black uppercase text-black leading-tight mb-1 break-words">{u.supplier || 'Unknown Brand'}</div>
                    <div className="font-bold text-black leading-tight mb-1 break-words">{u.fabric || 'Unknown Model'}</div>
                    <div className="text-black uppercase leading-tight break-words">{u.color || 'Color N/A'}</div>
                </div>
            </div>
        ))}
    </div>
  </div>
);

// --- CATEGORY DIVIDER PAGE ---
const getCategoryIcon = (categoryId: string) => {
  switch (categoryId) {
    case 'rugs': return Layers;
    case 'drapery': return GalleryVertical;
    case 'seating': return Armchair;
    case 'casegoods': return IsometricTableIcon;
    case 'lighting': return Lightbulb;
    case 'equipment': return Tv;
    case 'art': return Palette;
    default: return IsometricTableIcon;
  }
};

const CategoryCoverPage: React.FC<{ categoryName: string; categoryCode: string; categoryId: string; project: Project; id?: string }> = ({ categoryName, categoryCode, categoryId, project, id }) => {
  const Icon = getCategoryIcon(categoryId);
  
  return (
    <div id={id} className="w-[215.9mm] h-[279.4mm] relative p-[15mm] flex flex-col items-center justify-center page-break bg-white shadow-none mx-auto mb-8 print:mb-0 overflow-hidden text-black">
      {/* Decorative Frame */}
      <div className="absolute inset-[15mm] border-[8px] border-double border-slate-900 pointer-events-none"></div>
      <div className="absolute inset-[20mm] border border-slate-400 pointer-events-none opacity-50"></div>

      {/* Centered Content */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 w-full">
         <div className="p-10 rounded-full bg-slate-50 border-4 border-slate-100 shadow-sm mb-12">
            <Icon strokeWidth={1} size={100} className="text-slate-800" />
         </div>

         <div className="text-center">
             <div className="text-lg font-serif text-slate-500 italic mb-2 uppercase tracking-widest">Section</div>
             <h1 className="text-2xl font-serif text-black uppercase tracking-[0.5em] font-normal leading-tight mb-8">{categoryName}</h1>
             <div className="inline-block px-8 py-2 border-y-2 border-black">
                <span className="text-3xl font-mono font-black text-black">{categoryCode}</span>
             </div>
         </div>
      </div>

      {/* Project Logo at Bottom Right */}
      {project.logo && (
        <div className="absolute bottom-[25mm] right-[25mm] z-20">
            <img src={project.logo} className="h-16 object-contain" alt="Project Logo" />
        </div>
      )}
    </div>
  );
};

const SpecItemPage: React.FC<{ item: Item; project: Project; id?: string }> = ({ item, project, id }) => {
  const showWatermark = item.status === 'Approved' || item.status === 'Cancelled';
  const watermarkColor = item.status === 'Approved' ? 'text-black border-black' : 'text-black border-black';
  const watermarkText = item.status === 'Approved' ? 'APPROVED' : 'CANCELLED';
  const hasAttachments = item.pdfAttachments && item.pdfAttachments.length > 0;

  return (
    <div id={id} data-item-id={item.id} data-area={item.subArea} className="w-[215.9mm] min-h-[279.4mm] h-auto relative p-[15mm] flex flex-col page-break spec-item-page bg-white text-black shadow-none mx-auto mb-8 print:mb-0 overflow-hidden">
      <div className="absolute inset-[10mm] border-2 border-brand-cyan pointer-events-none"></div>
      
      <div className="flex justify-between items-start mb-6 z-10 min-h-[60mm] h-auto">
        <div className="flex gap-4">
            {[0, 1].map(i => (
              <div key={i} className="w-[55mm] h-[55mm] flex items-center justify-center overflow-hidden bg-white border border-black">
                {item.images[i] ? (
                  <img src={item.images[i]} className="w-full h-full object-contain" />
                ) : (
                  <span className="text-xs text-black font-black uppercase tracking-widest opacity-20">No Image</span>
                )}
              </div>
            ))}
        </div>

        <div className="w-[60mm] text-right">
            {project.logo && <img src={project.logo} className="h-12 object-contain ml-auto mb-4" />}
            <div className="text-xs text-black font-black uppercase tracking-widest truncate">{project.name}</div>
            <div className="text-xs text-black font-bold uppercase mb-6 truncate">{project.area}</div>
            
            <div className="mb-4">
              <div className="text-[10px] uppercase text-black font-black tracking-widest mb-1">Quantity</div>
              <div className="text-xl font-serif font-black text-black">{item.quantity} <span className="text-sm font-sans">{item.unit}</span></div>
            </div>

            <div className="mb-4">
              <div className="text-[10px] uppercase text-black font-black tracking-widest mb-1">Item Code</div>
              <div className="text-xl font-black text-black">{item.code}</div>
            </div>

            {item.subArea && (
                <div className="mb-4 text-right">
                  <div className="text-[8px] uppercase text-black font-black tracking-widest">Area</div>
                  <div className="text-xs font-black text-black uppercase truncate max-w-full">{item.subArea}</div>
                </div>
            )}
        </div>
      </div>

      <div className="flex-1 z-10 flex flex-col min-h-0">
          <div className="p-6 flex-1 flex flex-col relative">
            {item.type === 'Running Line' && (
              <div className="mb-6 grid grid-cols-2 gap-4 border-b-2 border-brand-cyan pb-4">
                 {[
                    {l: 'BRAND', v: item.brand}, 
                    {l: 'LINE', v: item.productLine},
                    {l: 'MODEL', v: item.model}, 
                    {l: 'FINISH', v: item.finish}
                 ].map(f => f.v ? (
                    <div key={f.l}>
                       <div className="text-[9px] font-black text-black uppercase">{f.l}</div>
                       <div className="text-xs font-bold text-black">{f.v}</div>
                    </div>
                 ) : null)}
                 {item.webLink && (
                    <div className="col-span-2">
                       <div className="text-[9px] font-black text-black uppercase">WEB LINK</div>
                       <a href={item.webLink} target="_blank" className="text-xs font-bold text-black underline truncate block">{item.webLink}</a>
                    </div>
                 )}
              </div>
            )}

            <h3 className={`font-serif font-black text-2xl mb-4 border-b-2 border-brand-cyan pb-2 text-black uppercase truncate mt-0`}>{item.name}</h3>
            
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-black font-bold mb-4 shrink-0">
                {item.description}
            </p>

            <div className="mt-4 grid grid-cols-4 gap-4 border-t border-black pt-4 mb-6 shrink-0">
               {['width', 'height', 'depth', 'diameter'].map(d => {
                   const val = (item as any)[d];
                   if(!val) return null;
                   return (
                     <div key={d}>
                       <div className="text-[8px] uppercase text-black font-black">{d.charAt(0).toUpperCase() + d.slice(1)}</div>
                       <div className="text-sm font-bold text-black truncate">{val}</div>
                     </div>
                   )
               })}
            </div>
            
            {item.isUpholstered && item.upholstery && item.upholstery.length > 0 && (
              <div className="mt-auto mb-4 py-4 border-t-2 border-b-2 border-black border-dashed text-center shrink-0 bg-white">
                  <div className="flex items-center justify-center gap-2 text-black font-black uppercase text-sm tracking-widest">
                     <Scissors className="w-4 h-4" />
                     ADDITIONAL UPHOLSTERY SPECS
                  </div>
                  <div className="text-[10px] font-bold uppercase mt-1 text-black">See attached specification sheet</div>
              </div>
            )}

            {(hasAttachments || item.pdfAttachment) && (
                <div className="mt-auto mb-4 py-2 border-l-4 border-red-600 bg-red-50 pl-4 shrink-0">
                    <div className="flex items-center gap-2 text-black font-black uppercase text-xs tracking-widest">
                        <FileText className="w-4 h-4 text-red-600" />
                        Attached Cut Sheet(s)
                    </div>
                    <div className="text-[10px] font-bold uppercase mt-1 text-black">Full PDF(s) attached on following pages</div>
                </div>
            )}

            {item.relatedItemIds && item.relatedItemIds.length > 0 && (
                <div className="mt-auto mb-2 p-2 bg-white border-l-4 border-black shrink-0">
                  <div className="text-[9px] font-black uppercase mb-1 flex items-center gap-1 text-black"><LinkIcon className="w-3 h-3"/> Related Specifications:</div>
                  <div className="text-[10px] font-bold truncate text-black">
                      {item.relatedItemIds.map(id => {
                        const related = project.items.find(r => r.id === id);
                        return related ? related.code : 'Unknown';
                      }).join(', ')}
                  </div>
                </div>
            )}

            <div className="flex justify-center shrink-0 relative min-h-[45mm] items-center mt-2 border-t border-black pt-2">
                  {showWatermark && (
                    <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 border-[8px] ${watermarkColor} opacity-70 pointer-events-none select-none rotate-[-15deg] whitespace-nowrap`}>
                        <div className={`text-4xl font-black uppercase tracking-[0.2em] px-6 py-3 ${watermarkColor.split(' ')[0]}`}>
                            {watermarkText}
                        </div>
                    </div>
                  )}

                  {item.images[2] ? (
                    <div className="p-1 bg-white">
                      <img src={item.images[2]} className="max-h-[45mm] object-contain" />
                    </div>
                  ) : (
                    <div className="w-full h-[10mm]"></div>
                  )}
            </div>
          </div>
      </div>

      <div className="mt-1 text-[8px] text-black font-black text-right uppercase tracking-[0.2em] z-10 flex justify-end gap-2">
          {item.lastChangeType && <span>REV: {item.lastChangeType} •</span>}
          <span>LAST MOD: {new Date(item.updatedAt).toLocaleDateString()</span>}
      </div>

      <div className="mt-1 z-10 shrink-0 h-[15mm]">
          <div className="bg-white p-3 text-black text-xs h-full overflow-hidden border-t border-black">
            <span className="font-black uppercase mr-2 tracking-widest bg-brand-cyan text-white px-1">Notes:</span> 
            <span className="font-bold note-text text-red-600">{item.notes}</span>
          </div>
      </div>
    </div>
  );
};

const SpecUpholsteryPage: React.FC<{ item: Item; project: Project; id?: string }> = ({ item, project, id }) => {
  return (
    <div id={id} data-item-id={item.id} data-area={item.subArea} className="w-[215.9mm] min-h-[279.4mm] h-auto relative p-[15mm] flex flex-col page-break bg-white text-black shadow-none mx-auto mb-8 print:mb-0 overflow-hidden">
      <div className="absolute inset-[10mm] border-2 border-brand-cyan pointer-events-none"></div>
      
      <div className="flex justify-between items-start mb-12 z-10 border-b-2 border-brand-cyan pb-6">
        <div className="flex flex-col justify-end max-w-[70%]">
            <div className="text-[10px] uppercase text-black font-black tracking-widest mb-2">Referenced Item Specification</div>
            <div className="text-5xl font-serif font-black text-black uppercase tracking-tighter mb-2 leading-none">{item.code}</div>
            <div className="text-xl font-bold text-black uppercase tracking-wide border-l-4 border-brand-cyan pl-4 py-1">{item.name}</div>
        </div>

        <div className="w-[30%] text-right">
            {project.logo && <img src={project.logo} className="h-20 object-contain ml-auto" />}
        </div>
      </div>

      <div className="flex-1 z-10 flex flex-col">
          <div className="p-2 flex-1 flex flex-col relative">
             <div className="flex items-center gap-3 mb-6 bg-black text-white px-4 py-2 w-full">
                <Scissors className="w-5 h-5" />
                <h3 className="font-black text-sm uppercase tracking-[0.2em]">
                    Upholstery Schedule & Finishes
                </h3>
             </div>

             <div className="flex-1 overflow-auto">
                 <table className="w-full text-xs border-collapse table-fixed">
                    <thead>
                        <tr className="bg-white text-left text-[9px] font-black uppercase text-black border-b-4 border-black">
                            <th className="p-3 w-[20%]">Location</th>
                            <th className="p-3 w-[15%] text-center">Swatch</th>
                            <th className="p-3 w-[25%]">Fabric / Material</th>
                            <th className="p-3 w-[20%]">Supplier / Ref</th>
                            <th className="p-3 w-[20%]">Comments</th>
                        </tr>
                    </thead>
                    <tbody>
                        {item.upholstery?.map(u => (
                            <tr key={u.id} className="border-b border-black last:border-0 hover:bg-gray-50">
                                <td className="p-3 font-bold text-black align-middle break-words text-sm">{u.location || 'General'}</td>
                                <td className="p-3 align-middle text-center">
                                    {u.image ? (
                                        <img src={u.image} className="w-16 h-16 object-cover border border-black inline-block shadow-sm" alt="Tex" />
                                    ) : (
                                        <div className="w-16 h-16 border border-dashed border-black inline-flex items-center justify-center">
                                           <span className="text-[8px] text-black font-bold">NO IMG</span>
                                        </div>
                                    )}
                                </td>
                                <td className="p-3 align-middle">
                                    <div className="font-black text-black text-sm">{u.fabric}</div>
                                    <div className="text-xs text-black font-bold mt-1">{u.color}</div>
                                </td>
                                <td className="p-3 font-bold text-black align-middle">
                                    <div className="text-black">{u.supplier}</div>
                                    <div className="text-[10px] font-mono mt-1 text-black">{u.reference}</div>
                                </td>
                                <td className="p-3 font-bold text-black align-middle text-xs italic text-black">{u.comments}</td>
                            </tr>
                        ))}
                    </tbody>
                 </table>
             </div>
          </div>
      </div>

      <div className="mt-4 z-10 shrink-0">
          <div className="bg-white p-3 text-black text-xs min-h-[15mm] border-t border-black">
             <span className="font-black uppercase mr-2 tracking-widest bg-brand-cyan text-white px-1">Item Notes:</span> 
             <span className="font-bold note-text text-red-600">{item.notes || 'See main specification sheet for full details.'}</span>
          </div>
      </div>

      <div className="mt-2 text-[8px] text-black font-black text-right uppercase tracking-[0.2em] z-10">
          Upholstery Attachment | {item.code}
      </div>
    </div>
  )
}

const SpecBookView: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentProject } = useProject();
  
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  
  // PDF Export State
  const [exportType, setExportType] = useState<'full' | 'area' | 'index' | 'single'>('full');
  const [selectedExportAreas, setSelectedExportAreas] = useState<string[]>([]);
  const [selectedSingleItem, setSelectedSingleItem] = useState<string>('');

  const contentRef = useRef<HTMLDivElement>(null);

  const [excelColumns, setExcelColumns] = useState([
    { key: 'code', label: 'Item Code', included: true },
    { key: 'category', label: 'Category', included: true },
    { key: 'subArea', label: 'Area/Location', included: true },
    { key: 'type', label: 'Spec Type', included: true },
    { key: 'name', label: 'Item Name', included: true },
    { key: 'brand', label: 'Brand', included: true },
    { key: 'productLine', label: 'Line', included: true },
    { key: 'model', label: 'Model', included: true },
    { key: 'finish', label: 'Finish', included: true },
    { key: 'quantity', label: 'Quantity', included: true },
    { key: 'unit', label: 'Unit', included: true },
    { key: 'status', label: 'Status', included: true },
    { key: 'upholstery', label: 'Upholstery Details', included: true },
    { key: 'width', label: 'Width', included: true },
    { key: 'height', label: 'Height', included: true },
    { key: 'depth', label: 'Depth', included: true },
    { key: 'diameter', label: 'Diameter', included: true },
    { key: 'webLink', label: 'Link', included: true },
    { key: 'description', label: 'Description', included: true },
    { key: 'notes', label: 'Notes', included: true },
  ]);

  const pagesData = useMemo(() => {
    if (!currentProject) return [];
    const pages: { id: string; component: React.ReactNode; label: string }[] = [];
    
    // Page Generation Logic
    pages.push({ id: 'page-cover', label: 'Cover Page', component: <ProjectCoverPage project={currentProject} id="page-cover" /> });
    pages.push({ id: 'page-index', label: 'General Index', component: <GeneralIndexPage items={sortItemsByCategory(currentProject.items)} id="page-index" /> });

    const itemsByArea: Record<string, Item[]> = {};
    currentProject.subAreas.forEach(area => itemsByArea[area] = []);
    itemsByArea['General'] = []; 
    currentProject.items.forEach(item => {
        const area = (item.subArea && currentProject.subAreas.includes(item.subArea)) ? item.subArea : 'General';
        if (!itemsByArea[area]) itemsByArea[area] = [];
        itemsByArea[area].push(item);
    });

    const hasAreas = currentProject.subAreas.length > 0;
    if (hasAreas) {
        const allAreas = [...currentProject.subAreas, 'General'];
        allAreas.forEach(areaName => {
            const areaItems = itemsByArea[areaName] || [];
            if (areaItems.length === 0) return;
            
            // Sort by CATEGORY ORDER first, then code
            areaItems.sort((a, b) => {
               const catIndexA = CATEGORIES.findIndex(c => c.id === a.categoryId);
               const catIndexB = CATEGORIES.findIndex(c => c.id === b.categoryId);
               // Safely handle unknown categories if any (push to end)
               if (catIndexA === -1) return 1;
               if (catIndexB === -1) return -1;
               
               if (catIndexA !== catIndexB) return catIndexA - catIndexB;
               return a.code.localeCompare(b.code);
            });

            const safeAreaId = areaName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

            pages.push({ id: `page-area-${safeAreaId}-cover`, label: `${areaName} Cover`, component: <AreaCoverPage areaName={areaName} id={`page-area-${safeAreaId}-cover`} /> });
            pages.push({ id: `page-area-${safeAreaId}-index`, label: `${areaName} Index`, component: <AreaIndexPage areaName={areaName} items={areaItems} id={`page-area-${safeAreaId}-index`} /> });

            const areaUpholsteriesRaw = areaItems.flatMap(item => (item.isUpholstered && item.upholstery) ? item.upholstery.map(u => ({ ...u, parentCode: item.code })) : []);
            if (areaUpholsteriesRaw.length > 0) {
                 const uniqueMap = new Map<string, any>();
                 areaUpholsteriesRaw.forEach(u => {
                     const key = `${u.supplier || ''}-${u.fabric || ''}-${u.color || ''}-${u.image ? 'img' : 'noimg'}`;
                     if(!uniqueMap.has(key)) uniqueMap.set(key, { ...u, relatedCodes: [u.parentCode] });
                     else {
                         const existing = uniqueMap.get(key);
                         if (!existing.relatedCodes.includes(u.parentCode)) existing.relatedCodes.push(u.parentCode);
                     }
                 });
                 const uniqueUpholsteries = Array.from(uniqueMap.values());
                 const CHUNK_SIZE = 12;
                 const totalGridPages = Math.ceil(uniqueUpholsteries.length / CHUNK_SIZE);
                 for (let i = 0; i < totalGridPages; i++) {
                     const chunk = uniqueUpholsteries.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
                     pages.push({ id: `page-area-${safeAreaId}-uphol-grid-${i}`, label: `${areaName} Finishes ${i + 1}`, component: <AreaUpholsteryGridPage areaName={areaName} upholsteries={chunk} pageIndex={i} totalPages={totalGridPages} id={`page-area-${safeAreaId}-uphol-grid-${i}`} /> });
                 }
            }
            
            let currentCategory = '';
            
            areaItems.forEach(item => {
                // INJECT CATEGORY COVER PAGE WHEN CATEGORY CHANGES
                if (item.categoryId !== currentCategory) {
                    currentCategory = item.categoryId;
                    const cat = CATEGORIES.find(c => c.id === currentCategory);
                    if (cat) {
                        pages.push({ 
                            id: `page-area-${safeAreaId}-cat-${cat.id}-cover`, 
                            label: `${cat.name} Divider`, 
                            component: <CategoryCoverPage 
                                categoryName={cat.name} 
                                categoryCode={cat.code} 
                                categoryId={cat.id} 
                                project={currentProject} 
                                id={`page-area-${safeAreaId}-cat-${cat.id}-cover`} 
                            /> 
                        });
                    }
                }

                pages.push({ id: `page-item-${item.id}`, label: `${item.code}`, component: <SpecItemPage item={item} project={currentProject} id={`page-item-${item.id}`} /> });
                if (item.isUpholstered && item.upholstery && item.upholstery.length > 0) pages.push({ id: `page-item-${item.id}-uphol`, label: `${item.code} Upholstery`, component: <SpecUpholsteryPage item={item} project={currentProject} id={`page-item-${item.id}-uphol`} /> });
                
                // MULTI PDF SUPPORT
                const attachments = (item.pdfAttachments && item.pdfAttachments.length > 0) 
                   ? item.pdfAttachments 
                   : (item.pdfAttachment ? [item.pdfAttachment] : []);
                   
                attachments.forEach((pdf, idx) => {
                    pages.push({ 
                        id: `page-item-${item.id}-pdf-${idx}`, 
                        label: `${item.code} Attach ${idx + 1}`, 
                        component: <PdfDocumentViewer base64={pdf} id={`page-item-${item.id}-pdf-${idx}`} itemId={item.id} /> 
                    });
                });
            });
        });
    } else {
        // No Areas Mode (Already groups by Category)
        // Since we updated CATEGORIES array order, this loop will automatically follow the new order
        CATEGORIES.forEach(cat => {
            const catItems = currentProject.items.filter(i => i.categoryId === cat.id).sort((a, b) => a.code.localeCompare(b.code));
            if (catItems.length === 0) return;
            pages.push({ 
                id: `page-cat-${cat.id}-cover`, 
                label: cat.name, 
                component: <CategoryCoverPage 
                    categoryName={cat.name} 
                    categoryCode={cat.code} 
                    categoryId={cat.id} 
                    project={currentProject} 
                    id={`page-cat-${cat.id}-cover`} 
                /> 
            });
            catItems.forEach(item => {
                pages.push({ id: `page-item-${item.id}`, label: item.code, component: <SpecItemPage item={item} project={currentProject} id={`page-item-${item.id}`} /> });
                if (item.isUpholstered && item.upholstery && item.upholstery.length > 0) pages.push({ id: `page-item-${item.id}-uphol`, label: `${item.code} Upholstery`, component: <SpecUpholsteryPage item={item} project={currentProject} id={`page-item-${item.id}-uphol`} /> });
                
                // MULTI PDF SUPPORT
                const attachments = (item.pdfAttachments && item.pdfAttachments.length > 0) 
                   ? item.pdfAttachments 
                   : (item.pdfAttachment ? [item.pdfAttachment] : []);
                   
                attachments.forEach((pdf, idx) => {
                    pages.push({ 
                        id: `page-item-${item.id}-pdf-${idx}`, 
                        label: `${item.code} Attach ${idx + 1}`, 
                        component: <PdfDocumentViewer base64={pdf} id={`page-item-${item.id}-pdf-${idx}`} itemId={item.id} /> 
                    });
                });
            });
        });
    }
    return pages;
  }, [currentProject]);

  if (!currentProject) return <div>Loading...</div>;

  const handlePrint = () => window.print();

  const handleToggleArea = (area: string) => {
     if (selectedExportAreas.includes(area)) setSelectedExportAreas(selectedExportAreas.filter(a => a !== area));
     else setSelectedExportAreas([...selectedExportAreas, area]);
  };

  const handleDownloadPDF = async () => {
    if (!contentRef.current) return;
    setIsGeneratingPdf(true);
    setShowPdfModal(false);

    try {
        const doc = new jsPDF({ unit: 'mm', format: 'letter' });
        const allPages = Array.from(contentRef.current.querySelectorAll('.page-break')) as HTMLElement[];
        
        const pagesToPrint = allPages.filter(page => {
            const pageId = page.id;
            const areaName = page.getAttribute('data-area');
            const itemId = page.getAttribute('data-item-id');
            
            if (exportType === 'full') return true;
            if (exportType === 'index') return pageId === 'page-cover' || pageId === 'page-index' || pageId.includes('-index');
            if (exportType === 'area') {
                if (!areaName) return false;
                if (selectedExportAreas.includes(areaName)) return true;
                if (itemId) {
                   const item = currentProject.items.find(i => i.id === itemId);
                   const itemArea = (item?.subArea && currentProject.subAreas.includes(item.subArea)) ? item.subArea : 'General';
                   return selectedExportAreas.includes(itemArea);
                }
                return false;
            }
            if (exportType === 'single') return itemId === selectedSingleItem;
            return false;
        });

        if (pagesToPrint.length === 0) {
            alert("No pages matched your selection criteria.");
            setIsGeneratingPdf(false);
            return;
        }
        
        for (let i = 0; i < pagesToPrint.length; i++) {
            const page = pagesToPrint[i];
            const itemId = page.getAttribute('data-item-id');
            if (i > 0) doc.addPage();

            const isPdfAttachment = page.querySelector('canvas') !== null;
            const isUpholstery = page.id.includes('uphol');
            const isUpholGrid = page.id.includes('uphol-grid');

            if (itemId && !isUpholstery && !isPdfAttachment && !isUpholGrid) { 
                const item = currentProject.items.find(it => it.id === itemId);
                if (!item) continue;
                await addSpecItemToPDF(doc, item, currentProject);
            } else {
                const canvas = await html2canvas(page, { scale: 2, useCORS: true, logging: false, scrollY: -window.scrollY, windowWidth: page.scrollWidth, windowHeight: page.scrollHeight });
                const imgData = canvas.toDataURL('image/jpeg', 0.90);
                doc.addImage(imgData, 'JPEG', 0, 0, 215.9, 279.4);
            }
        }
        const safeName = currentProject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        doc.save(`${safeName}_spec_book_${exportType}.pdf`);
    } catch (err) {
        console.error(err);
        alert("Failed to generate PDF.");
    } finally {
        setIsGeneratingPdf(false);
    }
  };

  const addSpecItemToPDF = async (doc: jsPDF, item: Item, project: Project) => {
    // Replicated exactly from previous logic to ensure consistent PDF output
    const BRAND_CYAN = '#000000';
    const MARGIN = 15;
    const PAGE_W = 215.9;
    const PAGE_H = 279.4;
    const CONTENT_W = PAGE_W - (MARGIN * 2);
    const HEADER_H = 60;
    const FOOTER_H = 20;
    const HEADER_START_Y = MARGIN;
    const BODY_START_Y = MARGIN + HEADER_H + 5;
    const MAX_Y = PAGE_H - MARGIN - FOOTER_H;
    
    const drawHeader = async () => {
        doc.setDrawColor(BRAND_CYAN);
        doc.setLineWidth(0.5);
        doc.rect(10, 10, PAGE_W - 20, PAGE_H - 20); 

        const BOX_SIZE = 55;
        for (let i = 0; i < 2; i++) {
            const x = MARGIN + (i * (BOX_SIZE + 4));
            const y = MARGIN;
            if (item.images[i]) {
                const dims = await getImageDims(item.images[i]);
                const scale = Math.min(BOX_SIZE / dims.w, BOX_SIZE / dims.h);
                const w = dims.w * scale;
                const h = dims.h * scale;
                const ix = x + (BOX_SIZE - w) / 2;
                const iy = y + (BOX_SIZE - h) / 2;
                doc.addImage(item.images[i], 'JPEG', ix, iy, w, h);
            }
        }

        const RIGHT_X = MARGIN + (BOX_SIZE * 2) + 10;
        let curRightY = MARGIN;
        if (project.logo) {
            const logoDims = await getImageDims(project.logo);
            const logoH = 12; 
            const logoScale = logoH / logoDims.h;
            const logoW = logoDims.w * logoScale;
            doc.addImage(project.logo, 'PNG', PAGE_W - MARGIN - logoW, curRightY, logoW, logoH);
            curRightY += logoH + 4;
        } else {
            curRightY += 10;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.text(project.name.toUpperCase(), PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 4;
        doc.setFontSize(8);
        doc.text(project.area?.toUpperCase() || '', PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 10;
        doc.setFontSize(7);
        doc.text("QUANTITY", PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 4;
        doc.setFont("times", "bold");
        doc.setFontSize(14);
        doc.text(`${item.quantity} ${item.unit}`, PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 8;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("ITEM CODE", PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 4;
        doc.setFontSize(14);
        doc.text(item.code, PAGE_W - MARGIN, curRightY, { align: 'right' });
        curRightY += 8;
        if (item.subArea) {
             doc.setFontSize(6);
             doc.text("AREA", PAGE_W - MARGIN, curRightY, { align: 'right' });
             curRightY += 3;
             doc.setFontSize(8);
             doc.text(item.subArea.toUpperCase(), PAGE_W - MARGIN, curRightY, { align: 'right' });
             curRightY += 6;
        }
    };
    const drawFooter = () => {
        const footerY = PAGE_H - MARGIN - 15;
        
        // LAST MODIFIED LINE - Moved above notes
        let modString = `LAST MOD: ${new Date(item.updatedAt).toLocaleDateString()}`;
        if(item.lastChangeType) modString = `REV: ${item.lastChangeType} • ` + modString;
        
        doc.setFontSize(6);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text(modString, PAGE_W - MARGIN, footerY - 2, { align: 'right' });

        // Notes Box
        doc.setFillColor(0, 0, 0); 
        doc.rect(MARGIN + 1, footerY + 2, 15, 4, 'F');
        doc.setTextColor(255, 255, 255); 
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.text("NOTES:", MARGIN + 2, footerY + 5);
        doc.setTextColor(220, 38, 38); 
        const noteLines = doc.splitTextToSize(item.notes || '', CONTENT_W - 20);
        doc.text(noteLines, MARGIN + 18, footerY + 5);
    };

    await drawHeader();
    let cursorY = BODY_START_Y; 
    
    if (item.type === 'Running Line') {
         const startX = MARGIN;
         const width = PAGE_W - (MARGIN * 2);
         const col1X = startX + 2;
         const col2X = startX + (width / 2) + 2;
         doc.setDrawColor(0, 0, 0); 
         doc.setLineWidth(0.5);
         doc.line(startX, cursorY, startX + width, cursorY);
         cursorY += 4;
         const rlData = [
             { l: 'BRAND', v: item.brand },
             { l: 'PRODUCT LINE', v: item.productLine },
             { l: 'MODEL', v: item.model },
             { l: 'FINISH', v: item.finish },
             { l: 'WEB LINK', v: item.webLink, link: true }
         ];
         let col = 0;
         for (let i = 0; i < rlData.length; i++) {
             const d = rlData[i];
             if (!d.v) continue;
             const x = col === 0 ? col1X : col2X;
             if (d.link) {
                 if (col === 1) { col = 0; cursorY += 10; }
                 doc.setFontSize(7);
                 doc.setTextColor(0, 0, 0);
                 doc.text(d.l, col1X, cursorY);
                 doc.setFontSize(9);
                 doc.setTextColor(0, 0, 0);
                 doc.textWithLink(d.v.substring(0, 60), col1X, cursorY + 4, { url: d.v });
                 cursorY += 10;
                 continue;
             }
             doc.setFontSize(7);
             doc.setTextColor(0, 0, 0); 
             doc.text(d.l, x, cursorY);
             doc.setFontSize(9);
             doc.setTextColor(0, 0, 0);
             doc.text(d.v, x, cursorY + 4);
             col++;
             if (col > 1) { col = 0; cursorY += 10; }
         }
         if (col === 1) cursorY += 10;
         cursorY += 4; 
    }
    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text(item.name.toUpperCase(), MARGIN + 5, cursorY);
    cursorY += 2;
    doc.setDrawColor(BRAND_CYAN);
    doc.line(MARGIN + 5, cursorY, PAGE_W - MARGIN - 5, cursorY);
    cursorY += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    const descLines = doc.splitTextToSize(item.description, CONTENT_W - 10);
    for (let i = 0; i < descLines.length; i++) {
        if (cursorY > MAX_Y - 25) { 
             drawFooter();
             doc.addPage();
             await drawHeader();
             cursorY = BODY_START_Y; 
             cursorY += 5;
        }
        doc.text(descLines[i], MARGIN + 5, cursorY);
        cursorY += 5;
    }
    cursorY += 2;
    const dims = ['width', 'height', 'depth', 'diameter'];
    let hasDims = false;
    dims.forEach(d => { if((item as any)[d]) hasDims = true; });
    if(hasDims) {
        if (cursorY > MAX_Y - 15) { 
             drawFooter();
             doc.addPage();
             await drawHeader();
             cursorY = BODY_START_Y;
        }
        cursorY += 2;
        doc.setDrawColor(0, 0, 0); 
        doc.line(MARGIN + 5, cursorY, PAGE_W - MARGIN - 5, cursorY);
        cursorY += 5;
        let dimX = MARGIN + 5;
        const colWidth = (CONTENT_W - 10) / 4;
        doc.setFontSize(6);
        doc.setTextColor(0, 0, 0); 
        doc.setFont("helvetica", "bold");
        dims.forEach((d, idx) => {
            const val = (item as any)[d];
            if (val) {
                doc.text(d.toUpperCase(), dimX + (colWidth * idx), cursorY);
                doc.setTextColor(0, 0, 0);
                doc.setFontSize(9);
                doc.text(val, dimX + (colWidth * idx), cursorY + 4);
                doc.setFontSize(6);
                doc.setTextColor(0, 0, 0);
            }
        });
        cursorY += 10;
    }
    if (item.isUpholstered && item.upholstery && item.upholstery.length > 0) {
        if (cursorY > MAX_Y - 25) {
             drawFooter();
             doc.addPage();
             await drawHeader();
             cursorY = BODY_START_Y;
             cursorY += 5;
        }
        cursorY += 5;
        doc.setDrawColor(0, 0, 0);
        doc.setLineDashPattern([1, 1], 0);
        doc.line(MARGIN + 10, cursorY, PAGE_W - MARGIN - 10, cursorY);
        cursorY += 5;
        doc.setFontSize(8);
        doc.text("ADDITIONAL UPHOLSTERY SPECS ATTACHED", PAGE_W / 2, cursorY, { align: 'center' });
        cursorY += 5;
        doc.line(MARGIN + 10, cursorY, PAGE_W - MARGIN - 10, cursorY);
        doc.setLineDashPattern([], 0);
        cursorY += 5;
    }
    if (item.images[2]) {
        const spaceRemaining = MAX_Y - cursorY;
        const minHeightNeeded = 40;
        if (spaceRemaining < minHeightNeeded) {
             drawFooter();
             doc.addPage();
             await drawHeader();
             cursorY = BODY_START_Y;
             cursorY += 5;
        }
        const availH = MAX_Y - cursorY - 5;
        const imgDims = await getImageDims(item.images[2]);
        const scale = Math.min((CONTENT_W - 10) / imgDims.w, availH / imgDims.h);
        const w = imgDims.w * scale;
        const h = imgDims.h * scale;
        const x = MARGIN + (CONTENT_W - w) / 2;
        doc.addImage(item.images[2], 'JPEG', x, cursorY, w, h);
        if (item.status === 'Approved' || item.status === 'Cancelled') {
            doc.setTextColor(50, 50, 50); 
            doc.setGState(new doc.GState({ opacity: 0.5 }));
            doc.setFontSize(40);
            doc.setFont("helvetica", "bold");
            doc.text(item.status === 'Approved' ? 'APPROVED' : 'CANCELLED', PAGE_W/2, cursorY + h/2, {align: 'center', angle: 45});
            doc.setGState(new doc.GState({ opacity: 1.0 }));
        }
        cursorY += h + 5;
    }
    drawFooter();
  };

  const handleExcelExport = () => {
    exportToExcel(currentProject, { columns: excelColumns });
    setShowExcelModal(false);
  };

  const toggleColumn = (index: number) => {
    const newCols = [...excelColumns];
    newCols[index].included = !newCols[index].included;
    setExcelColumns(newCols);
  };

  // Improved scroll logic using container scroll for reliability
  const scrollToPage = (id: string) => {
    const container = document.getElementById('main-scroll-container');
    const element = document.getElementById(id);
    
    if (container && element) {
        // Calculate offset relative to the container
        const topPos = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
        
        // Scroll with a small offset for padding (32px = p-8)
        container.scrollTo({
            top: topPos - 32, 
            behavior: 'smooth'
        });
    }
  };

  return (
    <div className="flex flex-col h-screen bg-vision-gradient dark:bg-vision-gradient-dark overflow-hidden print:block print:h-auto print:bg-white editorial-mode relative transition-colors duration-500">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[800px] h-[400px] bg-vision-primary/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* --- HEADER TOOLBAR (Updated UI) --- */}
      <div className="glass-panel m-4 mb-2 p-3 flex flex-col md:flex-row justify-between items-center z-50 no-print shadow-sm relative shrink-0 border border-white/60">
        <div className="flex items-center gap-4 w-full md:w-auto">
             <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-500 hover:text-slate-800 w-full md:w-auto" title="Return to Dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
             </Button>
             <div className="hidden md:block h-6 w-px bg-slate-300"></div>
             <h2 className="hidden md:block text-sm font-bold uppercase text-slate-800">{currentProject.name} <span className="text-slate-500 font-normal">/ Export Preview</span></h2>
        </div>
        <div className="flex flex-wrap gap-2 justify-center md:justify-end w-full md:w-auto mt-4 md:mt-0">
           <Button variant="secondary" onClick={() => setShowExcelModal(true)} title="Export Data to Excel">
             <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
           </Button>
           <Button 
              onClick={() => setShowPdfModal(true)} 
              className="shadow-lg shadow-vision-primary/30"
              title="Open PDF Generation Options"
           >
             <Download className="w-4 h-4 mr-2" />
             Generate PDF
           </Button>
           <Button onClick={handlePrint} variant="outline" className="border-vision-primary text-vision-primary hover:bg-vision-primary hover:text-black" title="Print Current View">
             <Printer className="w-4 h-4 mr-2" /> Print View
           </Button>
        </div>
      </div>

      {/* --- MAIN LAYOUT --- */}
      <div className="flex flex-1 overflow-hidden m-4 mt-2 gap-4">
          
          {/* --- LEFT SIDEBAR: MINIATURES (Updated UI) --- */}
          <aside className="w-80 rounded-3xl glass-panel flex-shrink-0 overflow-y-auto border border-white/60 no-print custom-scrollbar p-6 shadow-inner bg-white/40">
              <div className="text-xs font-bold uppercase text-slate-400 tracking-widest mb-4 sticky top-0 bg-white/40 backdrop-blur-md py-2 z-20 rounded-lg px-2">Pages Overview</div>
              <div className="space-y-6">
                  {pagesData.map((page, idx) => (
                      <div key={page.id} onClick={() => scrollToPage(page.id)} className="group cursor-pointer" title={`Scroll to ${page.label}`}>
                          <div className="relative w-full aspect-[0.77] bg-white shadow-sm overflow-hidden rounded-xl border-2 border-transparent group-hover:border-vision-primary transition-all transform group-hover:scale-105">
                              <div className="absolute top-0 left-0 origin-top-left transform scale-[0.28] pointer-events-none select-none w-[215.9mm] h-[279.4mm]">
                                  {/* Fix for duplicate IDs: render sidebar preview with modified ID */}
                                  {React.isValidElement(page.component) 
                                    ? React.cloneElement(page.component, { id: `sidebar-preview-${page.id}` } as any)
                                    : page.component}
                              </div>
                              <div className="absolute inset-0 bg-transparent"></div>
                          </div>
                          <div className="text-[10px] font-bold text-slate-500 mt-2 uppercase tracking-wide group-hover:text-vision-primary text-center truncate px-2">
                             {idx + 1}. {page.label}
                          </div>
                      </div>
                  ))}
              </div>
          </aside>

          {/* --- RIGHT CONTENT: FULL PREVIEW (Updated UI) --- */}
          <main className="flex-1 overflow-y-auto rounded-3xl bg-gray-100/50 p-8 relative shadow-inner border border-white/40" id="main-scroll-container">
              <div ref={contentRef} className="print-container mx-auto">
                 {pagesData.map(page => (
                     <React.Fragment key={page.id}>
                         {page.component}
                     </React.Fragment>
                 ))}
              </div>
              <div className="h-20"></div>
          </main>
      </div>

      {/* EXCEL MODAL (Updated UI) */}
      {showExcelModal && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-[100] no-print animate-in fade-in duration-200">
           <div className="glass-panel p-8 max-w-md w-full shadow-spatial">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-serif text-slate-800">Export Configuration</h3>
                <button onClick={() => setShowExcelModal(false)} title="Close Modal"><X className="w-6 h-6 text-slate-400 hover:text-red-500" /></button>
              </div>
              <div className="space-y-2 mb-8 max-h-60 overflow-y-auto border border-white/40 rounded-xl p-4 bg-white/30">
                 {excelColumns.map((col, idx) => (
                   <div key={col.key} 
                        onClick={() => toggleColumn(idx)}
                        className="flex items-center gap-3 p-2 hover:bg-white/50 rounded-lg cursor-pointer select-none transition-colors"
                        title={`Toggle ${col.label}`}
                   >
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${col.included ? 'bg-vision-primary text-black shadow-sm' : 'bg-white border border-gray-200'}`}>
                        {col.included && <Check className="w-3 h-3" />}
                      </div>
                      <span className="text-sm font-medium text-slate-800">{col.label}</span>
                   </div>
                 ))}
              </div>
              <Button onClick={handleExcelExport} className="w-full" title="Generate Excel File">Download .XLSX</Button>
           </div>
        </div>
      )}

      {/* COMPACT PDF EXPORT MODAL (Updated UI) */}
      {showPdfModal && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-[100] no-print animate-in fade-in duration-200 p-4">
            <div className="glass-panel p-8 max-w-sm w-full shadow-spatial border border-white/60">
                <div className="flex justify-between items-center mb-6 border-b border-white/20 pb-4">
                   <h3 className="text-lg font-serif text-slate-800 flex items-center gap-2">
                     <FileText className="w-5 h-5 text-vision-primary" /> Export PDF
                   </h3>
                   <button onClick={() => setShowPdfModal(false)} className="text-slate-500 hover:text-red-500" title="Close Modal">
                      <X className="w-5 h-5" />
                   </button>
                </div>

                <div className="space-y-4">
                    <div>
                       <label className="text-xs uppercase font-bold tracking-widest text-slate-500 block mb-2">Export Scope</label>
                       <div className="relative">
                          <select 
                             value={exportType}
                             onChange={(e) => setExportType(e.target.value as any)}
                             className="w-full appearance-none glass-input text-sm font-medium cursor-pointer"
                             title="Select what to include in the PDF"
                          >
                             <option value="full">Complete Spec Book</option>
                             <option value="area">Complete Area(s)</option>
                             <option value="single">Single Specification</option>
                             <option value="index">Indices Only</option>
                          </select>
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                             <ChevronDown className="w-4 h-4 text-slate-400" />
                          </div>
                       </div>
                    </div>

                    <div className="min-h-[80px]">
                        {exportType === 'area' && (
                            <div className="bg-white/40 border border-white/40 rounded-xl p-2 h-32 overflow-y-auto custom-scrollbar">
                                <div className="text-[10px] font-bold text-slate-500 uppercase mb-1 sticky top-0 bg-white/80 backdrop-blur-sm p-1 rounded">Select Areas</div>
                                {[...currentProject.subAreas, 'General'].map(area => (
                                    <div key={area} onClick={() => handleToggleArea(area)} className="flex items-center gap-2 cursor-pointer hover:bg-white/60 p-2 rounded-lg transition-colors" title={`Toggle ${area}`}>
                                        <div className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${selectedExportAreas.includes(area) ? 'bg-vision-primary text-black shadow-sm' : 'bg-white border border-gray-200'}`}>
                                            {selectedExportAreas.includes(area) && <Check className="w-3 h-3" />}
                                        </div>
                                        <span className="text-xs font-bold text-slate-700 uppercase truncate">{area}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {exportType === 'single' && (
                             <div>
                                 <label className="text-[10px] font-bold text-slate-500 uppercase mb-1 block">Search Item</label>
                                 <select 
                                    className="w-full glass-input text-xs"
                                    value={selectedSingleItem}
                                    onChange={(e) => setSelectedSingleItem(e.target.value)}
                                    title="Select item to export"
                                 >
                                    <option value="">-- Select Item --</option>
                                    {[...currentProject.items].sort((a,b) => a.code.localeCompare(b.code)).map(item => (
                                        <option key={item.id} value={item.id}>
                                            {item.code} - {item.name.substring(0, 25)}...
                                        </option>
                                    ))}
                                 </select>
                             </div>
                        )}

                        {exportType === 'full' && (
                           <div className="bg-vision-primary/5 border border-vision-primary/20 p-4 rounded-xl text-center">
                              <p className="text-xs font-medium text-slate-600">
                                 Generates entire book including all indices, areas, and attachments.
                              </p>
                           </div>
                        )}

                        {exportType === 'index' && (
                           <div className="bg-vision-primary/5 border border-vision-primary/20 p-4 rounded-xl text-center">
                              <p className="text-xs font-medium text-slate-600">
                                 Generates General Index & Area Indices only.
                              </p>
                           </div>
                        )}
                    </div>

                    <Button 
                        onClick={handleDownloadPDF} 
                        disabled={isGeneratingPdf || (exportType === 'area' && selectedExportAreas.length === 0) || (exportType === 'single' && !selectedSingleItem)}
                        className="w-full py-4 text-xs font-bold uppercase tracking-widest shadow-lg shadow-vision-primary/20"
                        title="Start PDF Generation"
                    >
                        {isGeneratingPdf ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> PROCESSING...</>
                        ) : (
                            <><Download className="w-4 h-4 mr-2" /> DOWNLOAD PDF</>
                        )}
                    </Button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default SpecBookView;
