
import ExcelJS from 'exceljs';
import { Project, CATEGORIES, Item } from '../types';

export interface ExportConfig {
  columns: {
    key: string;
    label: string;
    included: boolean;
  }[];
}

// Helper to convert base64 to ArrayBuffer
const base64ToArrayBuffer = (base64: string) => {
  const binaryString = window.atob(base64.split(',')[1]);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

// Helper to get image extension
const getImageExtension = (base64: string): 'png' | 'jpeg' => {
  if (base64.includes('image/png')) return 'png';
  return 'jpeg';
};

// Helper to generate a bar chart image
const createChartImage = (title: string, labels: string[], values: number[]): string => {
  const width = 800;
  const height = 400;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Title
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 40);

  // Layout Constants
  const padding = 60;
  const bottomPadding = 100; // Extra space for rotated labels
  const chartW = width - (padding * 2);
  const chartH = height - padding - bottomPadding;
  const maxVal = Math.max(...values, 1);

  // Draw Axes
  ctx.beginPath();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.moveTo(padding, padding);
  ctx.lineTo(padding, height - bottomPadding);
  ctx.lineTo(width - padding, height - bottomPadding);
  ctx.stroke();

  // Bars
  const barWidth = (chartW / labels.length) * 0.6;
  const spacing = (chartW / labels.length) * 0.4;

  values.forEach((val, i) => {
    const x = padding + (spacing/2) + (i * (barWidth + spacing));
    const barHeight = (val / maxVal) * chartH;
    const y = height - bottomPadding - barHeight;

    // Bar Gradient
    const gradient = ctx.createLinearGradient(0, y, 0, height - bottomPadding);
    gradient.addColorStop(0, '#67E8F9'); // Vision Primary
    gradient.addColorStop(1, '#22d3ee'); // Darker Cyan
    ctx.fillStyle = gradient;
    
    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillRect(x, y, barWidth, barHeight);
    ctx.shadowColor = 'transparent';

    // Border
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barWidth, barHeight);

    // Value Label
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(val.toString(), x + (barWidth/2), y - 10);

    // X-Axis Label (Rotated)
    ctx.save();
    ctx.translate(x + (barWidth/2), height - bottomPadding + 15);
    ctx.rotate(-Math.PI / 4);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '12px Arial';
    // Truncate if too long
    const label = labels[i].length > 15 ? labels[i].substring(0, 15) + '...' : labels[i];
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  return canvas.toDataURL('image/png');
};

export const exportToExcel = async (project: Project, config?: ExportConfig) => {
  // Create Workbook
  const workbook = new ExcelJS.Workbook();
  
  // --- METADATA ---
  workbook.creator = `${project.authorFirstName} ${project.authorLastName}`;
  workbook.lastModifiedBy = 'LuxeSpecs App';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Default columns if no config provided
  const configCols = config?.columns.filter(c => c.included) || [
    { key: 'code', label: 'Item Code', included: true },
    { key: 'category', label: 'Category', included: true },
    { key: 'subArea', label: 'Area/Location', included: true },
    { key: 'name', label: 'Item Name', included: true },
    { key: 'quantity', label: 'Qty', included: true },
    { key: 'unit', label: 'Unit', included: true },
    { key: 'status', label: 'Status', included: true },
    { key: 'brand', label: 'Brand', included: true },
    { key: 'description', label: 'Description', included: true },
    { key: 'notes', label: 'Notes', included: true },
  ];

  // Shared Sorting Function
  const sortItems = (items: Item[]) => {
      return [...items].sort((a, b) => {
        const catIndexA = CATEGORIES.findIndex(c => c.id === a.categoryId);
        const catIndexB = CATEGORIES.findIndex(c => c.id === b.categoryId);
        
        if (catIndexA !== catIndexB) {
          if (catIndexA === -1) return 1;
          if (catIndexB === -1) return -1;
          return catIndexA - catIndexB;
        }
        
        return a.code.localeCompare(b.code);
      });
  };

  // Shared Sheet Filling Function
  const fillSheetWithItems = (sheet: ExcelJS.Worksheet, items: Item[]) => {
      // Define Columns for ExcelJS
      const columns = [
        { header: 'Image', key: 'image', width: 15 }, 
        ...configCols.map(c => ({
          header: c.label,
          key: c.key,
          width: c.key === 'description' ? 40 : c.key === 'name' ? 30 : 15
        }))
      ];

      sheet.columns = columns;

      // Header Styling
      sheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
      sheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF334155' } // Slate 700
      };
      sheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
      sheet.getRow(1).height = 30;

      let currentCategoryId = '';

      // Process Rows
      for (const item of items) {
        // CATEGORY DIVIDER LOGIC
        if (item.categoryId !== currentCategoryId) {
            currentCategoryId = item.categoryId;
            const cat = CATEGORIES.find(c => c.id === currentCategoryId);
            const catLabel = cat ? `${cat.name} (${cat.code})` : 'Other Category';

            // Add Divider Row
            const dividerRow = sheet.addRow([catLabel.toUpperCase()]);
            
            // Merge across all available columns
            const colCount = sheet.columns.length || 1;
            sheet.mergeCells(dividerRow.number, 1, dividerRow.number, colCount);

            // Style the divider
            dividerRow.font = { bold: true, size: 12, color: { argb: 'FF1E293B' } }; // Slate 800
            dividerRow.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFCBD5E1' } // Slate 300
            };
            dividerRow.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
            dividerRow.height = 25;
        }

        const categoryName = CATEGORIES.find(c => c.id === item.categoryId)?.name || '';

        const rowValues: Record<string, any> = {};
        
        // Map item data to columns
        configCols.forEach(col => {
          switch(col.key) {
            case 'code': rowValues[col.key] = item.code; break;
            case 'category': rowValues[col.key] = categoryName; break;
            case 'subArea': rowValues[col.key] = item.subArea || 'General'; break;
            case 'type': rowValues[col.key] = item.type || 'Custom'; break;
            case 'name': rowValues[col.key] = item.name; break;
            case 'brand': rowValues[col.key] = item.brand || ''; break;
            case 'productLine': rowValues[col.key] = item.productLine || ''; break;
            case 'model': rowValues[col.key] = item.model || ''; break;
            case 'finish': rowValues[col.key] = item.finish || ''; break;
            case 'quantity': rowValues[col.key] = item.quantity; break;
            case 'unit': rowValues[col.key] = item.unit; break;
            case 'width': rowValues[col.key] = item.width || ''; break;
            case 'height': rowValues[col.key] = item.height || ''; break;
            case 'depth': rowValues[col.key] = item.depth || ''; break;
            case 'diameter': rowValues[col.key] = item.diameter || ''; break;
            case 'webLink': rowValues[col.key] = item.webLink || ''; break;
            case 'description': rowValues[col.key] = item.description; break;
            case 'notes': rowValues[col.key] = item.notes || ''; break;
            case 'status': rowValues[col.key] = item.status || 'Pending'; break;
            case 'upholstery': 
                if (item.isUpholstered && item.upholstery) {
                    rowValues[col.key] = item.upholstery.map(u => 
                        `[${u.location || 'Main'}: ${u.fabric || '-'} (${u.reference || '-'})]`
                    ).join('; ');
                } else {
                    rowValues[col.key] = '';
                }
                break;
            default: rowValues[col.key] = '';
          }
        });

        // Add the row
        const row = sheet.addRow(rowValues);
        
        // Set Row Height for Images
        row.height = 60; // Enough space for miniature
        row.alignment = { vertical: 'middle', wrapText: true };

        // Embed Image
        if (item.images && item.images.length > 0 && item.images[0]) {
          try {
            const imageId = workbook.addImage({
              buffer: base64ToArrayBuffer(item.images[0]),
              extension: getImageExtension(item.images[0]),
            });

            sheet.addImage(imageId, {
              tl: { col: 0, row: row.number - 1 }, // Top-left anchor
              br: { col: 1, row: row.number },     // Bottom-right anchor
              editAs: 'oneCell',
            });
          } catch (err) {
            console.warn("Failed to add image to excel", err);
          }
        }
      }
  };

  // --- SHEET 1: SUMMARY (All Items) ---
  const summarySheet = workbook.addWorksheet('Summary', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });
  fillSheetWithItems(summarySheet, sortItems(project.items));

  // --- SHEETS 2+: AREAS (Items by Area) ---
  // List distinct areas from items + project.subAreas, defaulting to 'General'
  const areas = Array.from(new Set([...project.subAreas, 'General']));

  areas.forEach(areaName => {
     // Filter items for this area
     // Match logic: if item.subArea matches areaName, OR if item.subArea is empty and areaName is 'General'
     const areaItems = project.items.filter(item => {
        const itemArea = item.subArea || 'General';
        return itemArea === areaName;
     });

     if (areaItems.length > 0) {
         // Sanitize sheet name (Excel max 31 chars, no special chars)
         let sheetName = areaName.replace(/[:\\\/?*\[\]]/g, ' ').trim().substring(0, 31);
         if (sheetName.toLowerCase() === 'summary' || sheetName.toLowerCase() === 'dashboard data' || sheetName.toLowerCase() === 'visuals') {
             sheetName = sheetName.substring(0, 25) + ' (A)';
         }
         
         // Avoid duplicate sheet names if sanitation caused collision
         if (workbook.getWorksheet(sheetName)) {
            let counter = 1;
            while(workbook.getWorksheet(`${sheetName.substring(0,28)} ${counter}`)) {
                counter++;
            }
            sheetName = `${sheetName.substring(0,28)} ${counter}`;
         }

         const areaSheet = workbook.addWorksheet(sheetName, {
            views: [{ state: 'frozen', ySplit: 1 }]
         });
         
         fillSheetWithItems(areaSheet, sortItems(areaItems));
     }
  });

  // --- DASHBOARD DATA SHEET ---
  const dashSheet = workbook.addWorksheet('Dashboard Data');
  
  // Table 1: Items by Category
  dashSheet.getCell('A1').value = "Items by Category";
  dashSheet.getCell('A1').font = { bold: true, size: 14 };
  dashSheet.getRow(2).values = ['Category', 'Count', 'Total Qty'];
  dashSheet.getRow(2).font = { bold: true };
  
  const catStats = CATEGORIES.map(cat => {
    const items = project.items.filter(i => i.categoryId === cat.id);
    const qty = items.reduce((acc, i) => acc + i.quantity, 0);
    return { name: cat.name, count: items.length, qty };
  });

  catStats.forEach(stat => {
    dashSheet.addRow([stat.name, stat.count, stat.qty]);
  });

  // Table 2: Items by Area
  const startRowArea = catStats.length + 5;
  dashSheet.getCell(`A${startRowArea}`).value = "Items by Area";
  dashSheet.getCell(`A${startRowArea}`).font = { bold: true, size: 14 };
  dashSheet.getRow(startRowArea + 1).values = ['Area', 'Count', 'Total Qty'];
  dashSheet.getRow(startRowArea + 1).font = { bold: true };

  const areaStats = areas.map(area => {
    const items = project.items.filter(i => {
      const iArea = i.subArea || 'General';
      return iArea === area;
    });
    const qty = items.reduce((acc, i) => acc + i.quantity, 0);
    return { name: area, count: items.length, qty };
  });

  areaStats.forEach(stat => {
    dashSheet.addRow([stat.name, stat.count, stat.qty]);
  });
  
  // Style Dashboard columns
  dashSheet.getColumn(1).width = 25;
  dashSheet.getColumn(2).width = 15;
  dashSheet.getColumn(3).width = 15;

  // --- VISUALS SHEET ---
  const visualsSheet = workbook.addWorksheet('Visuals');
  
  // 1. Generate Category Chart
  const catLabels = catStats.map(c => c.name);
  const catValues = catStats.map(c => c.count);
  const catChartBase64 = createChartImage("Specifications by Category", catLabels, catValues);
  
  const catChartId = workbook.addImage({
    buffer: base64ToArrayBuffer(catChartBase64),
    extension: 'png',
  });

  // 2. Generate Area Chart
  const areaLabels = areaStats.map(a => a.name);
  const areaValues = areaStats.map(a => a.count);
  const areaChartBase64 = createChartImage("Specifications by Area", areaLabels, areaValues);
  
  const areaChartId = workbook.addImage({
    buffer: base64ToArrayBuffer(areaChartBase64),
    extension: 'png',
  });

  // Add charts to sheet
  visualsSheet.addImage(catChartId, {
    tl: { col: 1, row: 1 },
    ext: { width: 800, height: 400 }
  });

  visualsSheet.addImage(areaChartId, {
    tl: { col: 1, row: 23 }, // Place below the first chart
    ext: { width: 800, height: 400 }
  });

  // --- EXPORT ---
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${project.name.replace(/\s+/g, '_')}_Master_Specs.xlsx`;
  anchor.click();
  window.URL.revokeObjectURL(url);
};
