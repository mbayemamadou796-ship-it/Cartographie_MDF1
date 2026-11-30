import React, { useEffect, useRef, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Member } from '../../types';
import { Maximize2 } from 'lucide-react';
import { getOfflineCoordinates } from '../../utils/geocoding';

interface InteractiveMapProps {
  members: Member[];
  selectedMemberId: string | null;
  onSelectMember: (member: Member) => void;
  onOpenDetailsModal: (member: Member) => void;
}

interface MappableMember {
  member: Member;
  lat: number;
  lng: number;
}

const TILE_PROVIDERS = [
  {
    name: 'CartoDB Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
    options: {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
      subdomains: 'abcd'
    }
  },
  {
    name: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }
  },
  {
    name: 'OSM France',
    url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    options: {
      attribution: '&copy; OpenStreetMap France',
      maxZoom: 19,
      subdomains: 'abc'
    }
  }
];

function escapeHtml(text?: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    (nLat !== 0 || nLng !== 0) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  );
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  members,
  selectedMemberId,
  onSelectMember,
  onOpenDetailsModal
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const onSelectMemberRef = useRef(onSelectMember);
  const onOpenDetailsModalRef = useRef(onOpenDetailsModal);
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  useEffect(() => {
    onSelectMemberRef.current = onSelectMember;
    onOpenDetailsModalRef.current = onOpenDetailsModal;
  }, [onSelectMember, onOpenDetailsModal]);

  // Resolve valid coordinates for every member (with deterministic city/zone fallback if missing)
  const mappableMembers = useMemo<MappableMember[]>(() => {
    const result: MappableMember[] = [];
    members.forEach((member) => {
      if (isValidCoordinate(member.latitude, member.longitude)) {
        result.push({
          member,
          lat: Number(member.latitude),
          lng: Number(member.longitude)
        });
      } else if (member.ville || member.zone || member.region) {
        const fallback = getOfflineCoordinates(member.ville || '', member.zone || member.region);
        if (isValidCoordinate(fallback.latitude, fallback.longitude)) {
          result.push({
            member,
            lat: fallback.latitude,
            lng: fallback.longitude
          });
        }
      }
    });
    return result;
  }, [members]);

  // Initialize Leaflet Map
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [46.603354, 1.888334],
      zoom: 6,
      zoomControl: false,
      attributionControl: false
    });

    // Custom Zoom control at top right
    L.control.zoom({ position: 'topright' }).addTo(map);

    let providerIndex = 0;
    let consecutiveErrors = 0;
    let hasLoadedTile = false;

    const attachTileLayer = (idx: number) => {
      if (!mapRef.current) return;
      if (tileLayerRef.current) {
        tileLayerRef.current.off();
        tileLayerRef.current.remove();
        tileLayerRef.current = null;
      }

      const provider = TILE_PROVIDERS[idx];
      if (!provider) {
        setTilesUnavailable(true);
        return;
      }

      consecutiveErrors = 0;
      const layer = L.tileLayer(provider.url, provider.options);

      layer.on('tileload', () => {
        hasLoadedTile = true;
        consecutiveErrors = 0;
        setTilesUnavailable(false);
      });

      layer.on('tileerror', () => {
        consecutiveErrors += 1;
        if (!hasLoadedTile && consecutiveErrors >= 3 && providerIndex + 1 < TILE_PROVIDERS.length) {
          providerIndex += 1;
          attachTileLayer(providerIndex);
        } else if (!hasLoadedTile && consecutiveErrors >= 6 && providerIndex + 1 >= TILE_PROVIDERS.length) {
          setTilesUnavailable(true);
        }
      });

      layer.addTo(map);
      tileLayerRef.current = layer;
    };

    mapRef.current = map;
    attachTileLayer(0);

    // Ensure Leaflet recalculates container size after layout/tab animations
    const invalidate = () => {
      if (mapRef.current) {
        mapRef.current.invalidateSize({ animate: false });
      }
    };

    const rafId = requestAnimationFrame(invalidate);
    const t1 = window.setTimeout(invalidate, 150);
    const t2 = window.setTimeout(invalidate, 400);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        invalidate();
      });
      resizeObserver.observe(container);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (resizeObserver) resizeObserver.disconnect();
      if (tileLayerRef.current) {
        tileLayerRef.current.off();
        tileLayerRef.current.remove();
        tileLayerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update Individual Member Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (mappableMembers.length === 0) return;

    const bounds = L.latLngBounds([]);

    // Group members by same base coordinates to apply a subtle circular offset so pins don't overlap directly
    const coordsMap = new Map<string, MappableMember[]>();
    mappableMembers.forEach((item) => {
      const key = `${item.lat.toFixed(3)}_${item.lng.toFixed(3)}`;
      if (!coordsMap.has(key)) coordsMap.set(key, []);
      coordsMap.get(key)!.push(item);
    });

    mappableMembers.forEach((item) => {
      const { member } = item;
      const key = `${item.lat.toFixed(3)}_${item.lng.toFixed(3)}`;
      const cityGroup = coordsMap.get(key) || [item];
      const indexInGroup = cityGroup.findIndex((entry) => entry.member.id === member.id);
      const totalInGroup = cityGroup.length;

      let lat = item.lat;
      let lng = item.lng;
      if (totalInGroup > 1) {
        const angle = (indexInGroup / totalInGroup) * 2 * Math.PI;
        const offsetRadius = 0.0075; // ~500-700m spread on map
        lat += Math.sin(angle) * offsetRadius;
        const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
        lng += (Math.cos(angle) * offsetRadius) / cosLat;
      }

      const isSelected = member.id === selectedMemberId;
      const initials = `${(member.prenom?.[0] || '').toUpperCase()}${(member.nom?.[0] || '').toUpperCase()}` || 'M';
      const safeNom = escapeHtml(member.nom);
      const safePrenom = escapeHtml(member.prenom);
      const safeFonction = escapeHtml(member.fonction || member.situationProfessionnelle || 'Membre MDF');
      const safeOrganisation = escapeHtml(member.organisation);
      const safeVille = escapeHtml(member.ville || 'France');
      const safeCp = escapeHtml(member.codePostal);
      const safeTel = escapeHtml(member.telephone);
      const safeEmail = escapeHtml(member.email);
      const safePhoto = member.photo ? escapeHtml(member.photo) : '';

      const customHtml = `
        <div class="relative flex items-center justify-center transition-all duration-300 transform cursor-pointer ${
          isSelected ? 'scale-125 z-50' : 'hover:scale-115'
        }">
          <div class="relative flex items-center justify-center w-10 h-10 rounded-full shadow-lg border-2 overflow-hidden ${
            isSelected
              ? 'bg-[#3fb222] border-white text-white ring-4 ring-[#3fb222]/50'
              : 'bg-white border-[#3fb222] text-[#2b7e16] ring-2 ring-[#3fb222]/20 hover:border-[#2b7e16]'
          }">
            ${
              safePhoto
                ? `<img src="${safePhoto}" alt="${safeNom}" class="w-full h-full object-cover" />`
                : `<span class="text-xs font-black tracking-tight ${isSelected ? 'text-white' : 'text-[#2b7e16]'}">${escapeHtml(initials)}</span>`
            }
          </div>
          <div class="absolute -bottom-1 w-2.5 h-2.5 ${
            isSelected ? 'bg-[#3fb222]' : 'bg-white border-b-2 border-r-2 border-[#3fb222]'
          } rotate-45"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: customHtml,
        className: 'custom-leaflet-marker',
        iconSize: [40, 42],
        iconAnchor: [20, 42],
        popupAnchor: [0, -42]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 font-sans text-slate-800 max-w-[280px]';
      popupContent.innerHTML = `
        <div class="flex items-center gap-3 mb-2.5">
          ${
            safePhoto
              ? `<img src="${safePhoto}" alt="${safeNom}" class="w-12 h-12 rounded-full object-cover border-2 border-[#3fb222] shadow-sm shrink-0" />`
              : `<div class="w-12 h-12 rounded-full bg-[#3fb222]/15 text-[#2a6816] flex items-center justify-center font-black text-sm border border-[#3fb222]/30 shrink-0">
                  ${escapeHtml(initials)}
                </div>`
          }
          <div class="min-w-0">
            <h4 class="font-bold text-sm text-slate-900 leading-tight truncate">${safePrenom} ${safeNom}</h4>
            <p class="text-xs text-[#2b7e16] font-bold mt-0.5 truncate">${safeFonction}</p>
            ${safeOrganisation ? `<p class="text-[11px] text-slate-500 truncate">${safeOrganisation}</p>` : ''}
          </div>
        </div>
        
        <div class="text-xs text-slate-700 space-y-1.5 my-2.5 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-200">
          <div class="flex items-center gap-1.5">
            <span class="font-semibold text-emerald-800">📍 Ville:</span> 
            <span class="font-medium text-slate-900">${safeVille} ${safeCp ? `(${safeCp})` : ''}</span>
          </div>
          ${
            safeTel
              ? `<div class="flex items-center gap-1.5"><span class="font-semibold text-emerald-800">📞 Tél:</span> <span class="font-medium text-slate-900">${safeTel}</span></div>`
              : ''
          }
          ${
            safeEmail
              ? `<div class="flex items-center gap-1.5 truncate"><span class="font-semibold text-emerald-800">✉️ Email:</span> <span class="font-medium text-slate-900 truncate">${safeEmail}</span></div>`
              : ''
          }
        </div>

        <button id="btn-popup-details-${escapeHtml(member.id)}" class="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#2be39d] via-[#48c92a] to-[#8de02d] text-emerald-950 rounded-xl text-xs font-extrabold hover:brightness-105 transition-all shadow-xs cursor-pointer">
          <span>Voir la fiche complète</span>
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
        </button>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 290,
        className: 'mdf-map-popup-light'
      });

      marker.on('click', () => {
        onSelectMemberRef.current(member);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-popup-details-${member.id}`);
        if (btn) {
          btn.onclick = () => {
            onOpenDetailsModalRef.current(member);
          };
        }
      });

      marker.addTo(map);
      markersRef.current.set(member.id, marker);
      bounds.extend([lat, lng]);
    });

    // Auto-fit map bounds if no specific member is selected
    if (!selectedMemberId && bounds.isValid()) {
      map.invalidateSize({ animate: false });
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [mappableMembers, selectedMemberId]);

  // Center on selected member
  useEffect(() => {
    if (!selectedMemberId || !mapRef.current) return;

    const selectedEntry = mappableMembers.find((item) => item.member.id === selectedMemberId);
    if (selectedEntry) {
      const map = mapRef.current;
      map.invalidateSize({ animate: false });
      map.flyTo([selectedEntry.lat, selectedEntry.lng], 12, {
        duration: 1.2
      });

      const marker = markersRef.current.get(selectedMemberId);
      if (marker) {
        setTimeout(() => {
          marker.openPopup();
        }, 800);
      }
    }
  }, [selectedMemberId, mappableMembers]);

  // Reset View to France
  const handleResetFranceView = () => {
    if (mapRef.current) {
      mapRef.current.invalidateSize({ animate: false });
      if (mappableMembers.length > 0) {
        const bounds = L.latLngBounds(mappableMembers.map((item) => [item.lat, item.lng]));
        if (bounds.isValid()) {
          mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
          return;
        }
      }
      mapRef.current.setView([46.603354, 1.888334], 6);
    }
  };

  return (
    <div className="relative w-full h-[400px] lg:h-[460px] rounded-3xl overflow-hidden shadow-sm border border-emerald-200 bg-[#e8f3ec]">
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Fallback notice if all external tile servers are unreachable */}
      {tilesUnavailable && (
        <div className="absolute top-14 left-4 z-10 bg-amber-50/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-md border border-amber-200 text-[11px] font-semibold text-amber-900">
          Fonds de carte indisponibles hors-ligne — marqueurs affichés.
        </div>
      )}

      {/* Recenter Button */}
      <div className="absolute bottom-4 left-4 z-10">
        <button
          onClick={handleResetFranceView}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/95 backdrop-blur text-slate-700 hover:text-emerald-800 text-xs font-semibold rounded-xl shadow-md border border-emerald-200 hover:border-emerald-400 transition-all active:scale-95 cursor-pointer"
          title="Recentrer la carte"
        >
          <Maximize2 className="w-3.5 h-3.5 text-emerald-600" />
          <span className="hidden sm:inline">Recentrer sur la France</span>
        </button>
      </div>

      {/* Legend Badge */}
      <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-md border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-slate-800">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
        </span>
        <span>
          {mappableMembers.length} membre{mappableMembers.length > 1 ? 's' : ''} cartographié{mappableMembers.length > 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
};
