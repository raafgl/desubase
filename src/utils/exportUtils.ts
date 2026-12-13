// xlsx is ~900 KB of source: load it only when a spreadsheet is actually read or written.
const loadXLSX = () => import('xlsx');
import { Manga } from '../types';
import { batchImportMangas } from '../services/api';
import { parseAuthorsString } from '../components/AuthorsInput';

/**
 * Import collection from JSON (.json)
 */
export async function importFromJSON(file: File, replace: boolean = false): Promise<number> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        if (!text || !text.trim()) {
          reject(new Error("The selected JSON file is empty"));
          return;
        }

        const data = JSON.parse(text);
        if (!Array.isArray(data)) {
          reject(new Error("Invalid format: expected a JSON array of mangas"));
          return;
        }

        const validEntries = data.filter((item) => item && typeof item === 'object' && (item.title || item.Title || item['Título']));
        if (validEntries.length === 0) {
          reject(new Error("No valid manga records found in JSON file (missing title)"));
          return;
        }

        await batchImportMangas(validEntries, replace);
        resolve(validEntries.length);
      } catch (err: any) {
        reject(new Error(err.message || "Failed to parse JSON file"));
      }
    };
    reader.onerror = () => reject(new Error("File reading error"));
    reader.readAsText(file);
  });
}

/**
 * Import collection from JSON, CSV, or Excel (.xlsx, .xls)
 */
export async function importFromFile(file: File, replace: boolean = false): Promise<number> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'json') {
    return importFromJSON(file, replace);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const buffer = e.target?.result;
        const XLSX = await loadXLSX();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          reject(new Error("Spreadsheet is empty"));
          return;
        }
        const sheet = workbook.Sheets[firstSheetName];
        const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet);

        if (!rows || rows.length === 0) {
          reject(new Error("No data rows found in file"));
          return;
        }

        const mangasToImport: Partial<Manga>[] = rows.map((row) => {
          const getVal = (...keys: string[]) => {
            for (const k of keys) {
              if (row[k] !== undefined && row[k] !== null && row[k] !== '') {
                return row[k];
              }
            }
            return '';
          };

          const title = String(getVal("Título", "Title", "title", "Nombre", "ID") || "").trim();
          const rawAuthors = String(getVal("Autor(es)", "Authors", "authors", "Autor", "Author") || "Desconocido").trim();
          const parsedAuthors = parseAuthorsString(rawAuthors);
          const authors = parsedAuthors.length > 0 ? parsedAuthors.join(', ') : (rawAuthors || "Desconocido");
          const volumes = Number(getVal("Volúmenes", "Volumes", "volumes", "Vols", "Tomos")) || 1;
          const readingYear = Number(getVal("Año de Lectura", "Reading Year", "readingYear", "Año", "Year")) || new Date().getFullYear();
          const score = Math.min(10, Math.max(0, Math.round(Number(getVal("Nota (0-10)", "Nota", "Score", "score", "Puntuación")) || 0)));
          const demography = String(getVal("Demografía", "Demography", "demography") || "");
          const publisher = String(getVal("Editorial", "Publisher", "publisher") || "");
          const coverImage = String(getVal("Cover", "Cover Image", "coverImage", "Imagen", "Image URL") || "");
          const notes = String(getVal("Notas", "Notes", "notes", "Comentarios") || "");

          let genres: string[] = [];
          const genresRaw = getVal("Géneros", "Genres", "genres", "Genero");
          if (typeof genresRaw === 'string') {
            genres = genresRaw.split(/[,;]/).map(g => g.trim()).filter(Boolean);
          } else if (Array.isArray(genresRaw)) {
            genres = genresRaw;
          }

          return {
            title,
            authors,
            volumes,
            readingYear,
            score,
            demography,
            publisher,
            coverImage,
            notes,
            genres
          };
        }).filter(m => m.title && m.title !== 'undefined');

        if (mangasToImport.length === 0) {
          reject(new Error("No valid entries with Title found in file"));
          return;
        }

        await batchImportMangas(mangasToImport, replace);
        resolve(mangasToImport.length);
      } catch (err: any) {
        reject(new Error(err.message || "Failed to process file"));
      }
    };

    reader.onerror = () => reject(new Error("File reading error"));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Export collection to Microsoft Excel (.xlsx)
 */
export async function exportToExcel(mangas: Manga[], filename: string = 'Manga_Database_Export.xlsx'): Promise<void> {
  const XLSX = await loadXLSX();
  const rows = mangas.map((m, index) => ({
    "Nº": index + 1,
    "Título": m.title,
    "Título Original": m.originalTitle || "",
    "Autor(es)": m.authors,
    "Artista/Dibujante": m.artist || "",
    "Volúmenes": m.volumes,
    "Año de Lectura": m.readingYear,
    "Nota (0-10)": m.score,
    "Demografía": m.demography || "",
    "Editorial": m.publisher || "",
    "Revista": m.magazine || "",
    "Géneros": Array.isArray(m.genres) ? m.genres.join(", ") : "",
    "Notas": m.notes || "",
    "Fecha Registro": m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet['!cols'] = [
    { wch: 5 },  // Nº
    { wch: 30 }, // Título
    { wch: 20 }, // Título Original
    { wch: 25 }, // Autor
    { wch: 20 }, // Artista
    { wch: 12 }, // Volúmenes
    { wch: 15 }, // Año Lectura
    { wch: 12 }, // Nota
    { wch: 15 }, // Demografía
    { wch: 20 }, // Editorial
    { wch: 18 }, // Revista
    { wch: 25 }, // Géneros
    { wch: 35 }, // Notas
    { wch: 15 }  // Fecha
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Colección de Mangas');

  XLSX.writeFile(workbook, filename);
}

/**
 * Export collection to CSV (.csv)
 */
export async function exportToCSV(mangas: Manga[], filename: string = 'Manga_Database_Export.csv'): Promise<void> {
  const XLSX = await loadXLSX();
  const rows = mangas.map((m, index) => ({
    "ID": m.id,
    "Título": m.title,
    "Título Original": m.originalTitle || "",
    "Autor(es)": m.authors,
    "Volúmenes": m.volumes,
    "Año de Lectura": m.readingYear,
    "Nota": m.score,
    "Editorial": m.publisher || "",
    "Géneros": Array.isArray(m.genres) ? m.genres.join("; ") : "",
    "Notas": m.notes || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csvOutput = XLSX.utils.sheet_to_csv(worksheet);

  const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export collection to JSON (.json)
 */
export function exportToJSON(mangas: Manga[], filename: string = 'Manga_Database_Export.json') {
  const jsonStr = JSON.stringify(mangas, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export collection to all three formats sequentially (Excel, CSV, and JSON)
 */
export async function exportAllFormats(mangas: Manga[], baseFilename: string = 'Manga_Database_Export'): Promise<void> {
  // 1. Export Excel
  await exportToExcel(mangas, `${baseFilename}.xlsx`);
  
  // Brief pause between browser downloads
  await new Promise((resolve) => setTimeout(resolve, 350));
  
  // 2. Export CSV
  await exportToCSV(mangas, `${baseFilename}.csv`);
  
  // Brief pause between browser downloads
  await new Promise((resolve) => setTimeout(resolve, 350));
  
  // 3. Export JSON
  exportToJSON(mangas, `${baseFilename}.json`);
}

