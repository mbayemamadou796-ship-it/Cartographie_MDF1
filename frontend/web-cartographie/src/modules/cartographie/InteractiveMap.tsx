import React, { useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import { Member } from '../../types';
import { Maximize2, MapPin } from 'lucide-react';
import { normalizeCommuneName } from '../../../../../shared/utils/frenchCommunes';

interface InteractiveMapProps {
  members: Member[];
  selectedMemberId: string | null;
  onSelectMember: (member: Member) => void;
  onOpenDetailsModal: (member: Member) => void;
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

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Default center on France
    const map = L.map(mapContainerRef.current, {
      center: [46.603354, 1.888334],
      zoom: 6,
      zoomControl: false,
      attributionControl: false
    });

    // Custom Zoom control at top right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // CartoDB Voyager / Light tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
      subdomains: 'abcd'
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update Individual Member Markers (Without any cluster text labels like '2 Saint-Denis')
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (members.length === 0) return;

    const bounds = L.latLngBounds([]);

    // Group members by same base coordinates to apply a neat subtle circular offset so pins don't overlap directly
    const coordsMap = new Map<string, Member[]>();
    members.forEach((m) => {
      const key = `${m.latitude.toFixed(3)}_${m.longitude.toFixed(3)}`;
      if (!coordsMap.has(key)) coordsMap.set(key, []);
      coordsMap.get(key)!.push(m);
    });

    members.forEach((member) => {
      const key = `${member.latitude.toFixed(3)}_${member.longitude.toFixed(3)}`;
      const cityGroup = coordsMap.get(key) || [member];
      const indexInGroup = cityGroup.findIndex((m) => m.id === member.id);
      const totalInGroup = cityGroup.length;

      // Subtle radius offset if multiple members are at the exact same location
      let lat = member.latitude;
      let lng = member.longitude;
      if (totalInGroup > 1) {
        const angle = (indexInGroup / totalInGroup) * 2 * Math.PI;
        const offsetRadius = 0.0075; // ~500-700m spread on map
        lat += Math.sin(angle) * offsetRadius;
        lng += (Math.cos(angle) * offsetRadius) / Math.cos((lat * Math.PI) / 180);
      }

      const isSelected = member.id === selectedMemberId;
      const initials = `${(member.prenom?.[0] || '').toUpperCase()}${(member.nom?.[0] || '').toUpperCase()}` || 'M';

      // Clean, elegant pin icon without any horizontal text pill banner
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
              member.photo
                ? `<img src="${member.photo}" alt="${member.nom}" class="w-full h-full object-cover" />`
                : `<span class="text-xs font-black tracking-tight ${isSelected ? 'text-white' : 'text-[#2b7e16]'}">${initials}</span>`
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

      // Popup Content for each member
      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 font-sans text-slate-800 max-w-[280px]';
      popupContent.innerHTML = `
        <div class="flex items-center gap-3 mb-2.5">
          ${
            member.photo
              ? `<img src="${member.photo}" alt="${member.nom}" class="w-12 h-12 rounded-full object-cover border-2 border-[#3fb222] shadow-sm shrink-0" />`
              : `<div class="w-12 h-12 rounded-full bg-[#3fb222]/15 text-[#2a6816] flex items-center justify-center font-black text-sm border border-[#3fb222]/30 shrink-0">
                  ${initials}
                </div>`
          }
          <div class="min-w-0">
            <h4 class="font-bold text-sm text-slate-900 leading-tight truncate">${member.prenom} ${member.nom}</h4>
            <p class="text-xs text-[#2b7e16] font-bold mt-0.5 truncate">${member.fonction || member.situationProfessionnelle || 'Membre MDF'}</p>
            ${member.organisation ? `<p class="text-[11px] text-slate-500 truncate">${member.organisation}</p>` : ''}
          </div>
        </div>
        
        <div class="text-xs text-slate-700 space-y-1.5 my-2.5 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-200">
          <div class="flex items-center gap-1.5">
            <span class="font-semibold text-emerald-800">📍 Ville:</span> 
            <span class="font-medium text-slate-900">${member.ville || 'France'} ${member.codePostal ? `(${member.codePostal})` : ''}</span>
          </div>
          ${
            member.telephone
              ? `<div class="flex items-center gap-1.5"><span class="font-semibold text-emerald-800">📞 Tél:</span> <span class="font-medium text-slate-900">${member.telephone}</span></div>`
              : ''
          }
          ${
            member.email
              ? `<div class="flex items-center gap-1.5 truncate"><span class="font-semibold text-emerald-800">✉️ Email:</span> <span class="font-medium text-slate-900 truncate">${member.email}</span></div>`
              : ''
          }
        </div>

        <button id="btn-popup-details-${member.id}" class="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#2be39d] via-[#48c92a] to-[#8de02d] text-emerald-950 rounded-xl text-xs font-extrabold hover:brightness-105 transition-all shadow-xs cursor-pointer">
          <span>Voir la fiche complète</span>
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
        </button>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 290,
        className: 'mdf-map-popup-light'
      });

      marker.on('click', () => {
        onSelectMember(member);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-popup-details-${member.id}`);
        if (btn) {
          btn.onclick = () => {
            onOpenDetailsModal(member);
          };
        }
      });

      marker.addTo(map);
      markersRef.current.set(member.id, marker);
      bounds.extend([lat, lng]);
    });

    // Auto-fit map bounds if no specific member is selected
    if (!selectedMemberId && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [members, selectedMemberId, onSelectMember, onOpenDetailsModal]);

  // Center on selected member
  useEffect(() => {
    if (!selectedMemberId || !mapRef.current) return;

    const selectedMember = members.find((m) => m.id === selectedMemberId);
    if (selectedMember) {
      const map = mapRef.current;
      map.flyTo([selectedMember.latitude, selectedMember.longitude], 12, {
        duration: 1.2
      });

      const marker = markersRef.current.get(selectedMemberId);
      if (marker) {
        setTimeout(() => {
          marker.openPopup();
        }, 800);
      }
    }
  }, [selectedMemberId, members]);

  // Reset View to France
  const handleResetFranceView = () => {
    if (mapRef.current) {
      if (members.length > 0) {
        const bounds = L.latLngBounds(members.map((m) => [m.latitude, m.longitude]));
        mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
      } else {
        mapRef.current.setView([46.603354, 1.888334], 6);
      }
    }
  };

  return (
    <div className="relative w-full h-full min-h-[380px] lg:min-h-[440px] rounded-3xl overflow-hidden shadow-sm border border-emerald-200 bg-white">
      <div ref={mapContainerRef} className="w-full h-full z-0 min-h-[380px] lg:min-h-[440px]" />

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
          {members.length} membre{members.length > 1 ? 's' : ''} cartographié{members.length > 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
};
