import fs from 'node:fs';
import path from 'node:path';
import type { RemnantRecord, SpeciesRecord, TrailRecord } from '../data/types';
import { REMNANTS } from '../data/remnants';
import { TRAILS } from '../data/trails';

export interface CatalogSnapshot {
  generated_at: string;
  stats: {
    total_species: number;
    flora_count: number;
    fauna_count: number;
    fungi_count: number;
    threatened_count: number;
    verified_photos_count: number;
    remnants_count: number;
    trails_count: number;
  };
  species: SpeciesRecord[];
  remnants: RemnantRecord[];
  trails: TrailRecord[];
}

let cached: CatalogSnapshot | null = null;

export function getCatalog(): CatalogSnapshot {
  if (cached) return cached;
  const snapPath = path.resolve(process.cwd(), 'src', 'data', 'catalog.snapshot.json');
  if (fs.existsSync(snapPath)) {
    cached = JSON.parse(fs.readFileSync(snapPath, 'utf8')) as CatalogSnapshot;
    return cached;
  }
  return {
    generated_at: new Date().toISOString(),
    stats: {
      total_species: 0,
      flora_count: 0,
      fauna_count: 0,
      fungi_count: 0,
      threatened_count: 0,
      verified_photos_count: 0,
      remnants_count: REMNANTS.length,
      trails_count: TRAILS.length,
    },
    species: [],
    remnants: REMNANTS,
    trails: TRAILS,
  };
}

export const MEDIA_BASE = '/media';

export function speciesThumbUrl(sp: SpeciesRecord): string | null {
  const m = sp.media?.[0];
  return m ? `${MEDIA_BASE}/${m.r2_key_thumb}` : null;
}

export function speciesLargeUrl(sp: SpeciesRecord): string | null {
  const m = sp.media?.[0];
  return m ? `${MEDIA_BASE}/${m.r2_key_large}` : null;
}

export function renderSimpleMarkdown(md: string): string {
  const lines = md.split('\n');
  const html: string[] = [];
  let inList = false;

  const inline = (txt: string) =>
    txt
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (line.startsWith('### ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith('- ')) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${inline(line.slice(2))}</li>`);
    } else {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<p>${inline(line)}</p>`);
    }
  }
  if (inList) html.push('</ul>');
  return html.join('\n');
}
