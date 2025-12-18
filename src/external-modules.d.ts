declare module '@google/genai' {
  export class GoogleGenAI {
    constructor(config: { apiKey: string });
    [key: string]: any;
  }
}

declare module 'pdfjs-dist' {
  export const GlobalWorkerOptions: any;
  export const getDocument: any;
}

declare module 'jspdf' {
  export default class jsPDF {
    constructor(config?: any);
    [key: string]: any;
  }
}

declare module 'exceljs' {
  namespace ExcelJS {
    class Workbook {
      creator: string;
      lastModifiedBy: string;
      created: Date;
      modified: Date;
      addWorksheet(name: string, options?: any): any;
      getWorksheet(name: string): any;
      addImage(options: any): any;
      xlsx: {
        writeBuffer(): Promise<ArrayBuffer>;
      };
    }
    interface Worksheet {
      [key: string]: any;
    }
  }
  export = ExcelJS;
}
