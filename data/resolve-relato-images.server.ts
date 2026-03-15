/**
 * Resolve imagens do relato a partir da pasta do caso.
 * Usado apenas no servidor (usa fs) — importar somente de Server Components.
 */
import fs from "fs";
import path from "path";
import type { CasePageData, CasePageRelatoImage } from "@/types/case-page-data";

const IMAGE_EXT = /\.(jpg|jpeg|png|gif|webp)$/i;

/**
 * Retorna as imagens do relato: sections.relatoImages se definido, senão
 * lista os arquivos de imagem da pasta photosFolder (public/casos/{photosFolder}).
 */
export function getResolvedRelatoImages(caseData: CasePageData): CasePageRelatoImage[] {
  const sections = caseData.sections ?? {};
  const relatoImages = sections.relatoImages;
  if (relatoImages?.length) return relatoImages;
  const photosFolder = caseData.photosFolder;
  if (!photosFolder?.trim()) return [];
  const dir = path.join(process.cwd(), "public", "casos", photosFolder);
  let files: string[];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const imageFiles = files.filter((f) => IMAGE_EXT.test(f)).sort();
  return imageFiles.map((f) => ({
    src: `/casos/${photosFolder}/${f}`,
    caption: f.replace(/\.[^.]+$/, ""),
  }));
}
