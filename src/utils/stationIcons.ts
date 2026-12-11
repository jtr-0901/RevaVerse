import type {
  SemanticStationKind,
  Station,
  StationCategory,
} from '../types/campus';

export type { SemanticStationKind };

export interface CategoryMeta {
  label: string;
  color: string;
  bgTint: string;
  svgPath: string;
}

export function getSemanticKind(station: Station): SemanticStationKind {
  if (station.iconKind) return station.iconKind;
  if (station.category === 'gate') return 'gate';
  if (station.category === 'sports') return 'sports';
  if (station.category === 'academic') return 'academic';
  if (station.category === 'parking') {
    return station.name.toLowerCase().includes('faculty')
      ? 'faculty-parking'
      : 'parking';
  }
  const lower = station.name.toLowerCase();
  if (lower.includes('security')) {
    return 'security';
  }
  if (lower.includes('health') || lower.includes('clinic')) {
    return 'medical';
  }
  if (lower.includes('cafe')) {
    return 'cafe';
  }
  if (station.category === 'dining') return 'dining';
  if (station.id === 'library' || lower.includes('library')) {
    return 'library';
  }
  if (lower.includes('guest house')) {
    return 'hotel';
  }
  if (lower.includes('quarters')) {
    return 'residential';
  }
  if (station.restricted || lower.includes('hostel')) {
    return 'hostel';
  }
  if (station.category === 'facility') return 'facility';
  return 'venue';
}

export const CATEGORY_LABELS: Record<StationCategory, string> = {
  gate: 'Campus Gate',
  academic: 'Academic Block',
  dining: 'Dining / Mess / Cafe',
  sports: 'Sports Facility',
  parking: 'Parking Area',
  facility: 'Medical / Residence / Library / Admin',
  venue: 'Temple / Amphitheatre / Landmark',
};

export const SEMANTIC_META: Record<SemanticStationKind, CategoryMeta> = {
  gate: {
    label: 'Entrance Gate',
    color: '#1D4ED8',
    bgTint: '#EFF6FF',
    svgPath:
      '<path d="M4 21V9a8 8 0 0 1 16 0v12"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/><path d="M2 21h20"/>',
  },
  security: {
    label: 'Security Office',
    color: '#1E3A8A',
    bgTint: '#DBEAFE',
    svgPath:
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  },
  academic: {
    label: 'Academic Block',
    color: '#2563EB',
    bgTint: '#EFF6FF',
    svgPath:
      '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  },
  dining: {
    label: 'Dining & Mess',
    color: '#D97706',
    bgTint: '#FFFBEB',
    svgPath:
      '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  },
  cafe: {
    label: 'Cafe & Snacks',
    color: '#B45309',
    bgTint: '#FEF3C7',
    svgPath:
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/>',
  },
  medical: {
    label: 'Medical Clinic',
    color: '#E11D48',
    bgTint: '#FFF1F2',
    svgPath:
      '<path d="M12 6v12"/><path d="M6 12h12"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
  },
  residential: {
    label: 'Faculty Quarters',
    color: '#4F46E5',
    bgTint: '#EEF2FF',
    svgPath:
      '<path d="M3 10l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  },
  hotel: {
    label: 'Guest House',
    color: '#0284C7',
    bgTint: '#E0F2FE',
    svgPath:
      '<path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/>',
  },
  hostel: {
    label: 'Student Hostel',
    color: '#DC2626',
    bgTint: '#FEF2F2',
    svgPath:
      '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  },
  sports: {
    label: 'Sports & Stadium',
    color: '#059669',
    bgTint: '#ECFDF5',
    svgPath:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  },
  library: {
    label: 'Library & Learning',
    color: '#7C3AED',
    bgTint: '#F5F3FF',
    svgPath:
      '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  },
  parking: {
    label: 'Outer Parking',
    color: '#0369A1',
    bgTint: '#E0F2FE',
    svgPath:
      '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
  },
  'faculty-parking': {
    label: 'Faculty Parking',
    color: '#4338CA',
    bgTint: '#E0E7FF',
    svgPath:
      '<circle cx="12" cy="12" r="9"/><path d="M9.5 16V8h3.5a2.5 2.5 0 0 1 0 5H9.5"/>',
  },
  facility: {
    label: 'Campus Facility',
    color: '#0F766E',
    bgTint: '#F0FDFA',
    svgPath:
      '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  },
  venue: {
    label: 'Temple / Amphitheatre / Landmark',
    color: '#15803D',
    bgTint: '#F0FDF4',
    svgPath:
      '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  },
};
