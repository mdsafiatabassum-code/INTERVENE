/// <reference types="google.maps" />
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Building2,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { MapsGroundingResult } from '../types.ts';
import { verifyPlacesMapsApi } from '../services/api.ts';

interface PlaceResultCard {
  id: string;
  name: string;
  address: string;
  phone: string;
  uri: string;
  lat: number;
  lng: number;
  category: 'police' | 'bank';
}

const CITY_PRESETS: { id: string; label: string; lat: number; lng: number }[] = [
  { id: 'bengaluru', label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { id: 'delhi', label: 'New Delhi', lat: 28.6139, lng: 77.209 },
  { id: 'mumbai', label: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { id: 'hyderabad', label: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { id: 'chennai', label: 'Chennai', lat: 13.0827, lng: 80.2707 },
];

function checkQuotaErrorAndDispatch(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string; status?: number | string })?.code;
  const status = (err as { status?: number | string })?.status;
  if (
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'OVER_QUERY_LIMIT' ||
    code === 'OVER_QUERY_LIMIT' ||
    code === 'RESOURCE_EXHAUSTED' ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

function MarkerItem({
  place,
  selected,
  onSelect,
}: {
  place: PlaceResultCard;
  selected: boolean;
  onSelect: () => void;
}) {
  const [markerRef, setMarkerRef] = useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const refCb = useCallback((m: google.maps.marker.AdvancedMarkerElement | null) => {
    setMarkerRef(m);
  }, []);

  return (
    <>
      <AdvancedMarker
        ref={refCb}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={onSelect}
      >
        <Pin
          background={place.category === 'police' ? '#C8F135' : '#38BDF8'}
          borderColor="#0A0B0D"
          glyphColor="#0A0B0D"
          scale={selected ? 1.2 : 1}
        />
      </AdvancedMarker>
      {selected && markerRef && (
        <InfoWindow anchor={markerRef} onCloseClick={onSelect} maxWidth={260}>
          <div className="p-1 text-xs text-slate-900">
            <p className="font-semibold text-sm">{place.name}</p>
            {place.address && <p className="mt-1 text-slate-700">{place.address}</p>}
            {place.phone && <p className="mt-1 font-medium text-slate-800">{place.phone}</p>}
            {place.uri && (
              <a
                href={place.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-blue-700 underline"
              >
                <span>Open in Google Maps</span>
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function InteractiveMapInner({
  centerLat,
  centerLng,
  category,
  searchQuery,
  searchTrigger,
}: {
  centerLat: number;
  centerLng: number;
  category: 'police' | 'bank';
  searchQuery: string;
  searchTrigger: number;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const loadingStatus = useApiLoadingStatus();

  const [places, setPlaces] = useState<PlaceResultCard[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (map) {
      map.panTo({ lat: centerLat, lng: centerLng });
    }
  }, [map, centerLat, centerLng]);

  useEffect(() => {
    if (loadingStatus === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  }, [loadingStatus]);

  useEffect(() => {
    if (!placesLib) return;
    const trimmedQuery = searchQuery.trim();
    const requestKey = `${centerLat.toFixed(4)},${centerLng.toFixed(4)}:${category}:${trimmedQuery}:${searchTrigger}`;
    if (lastKeyRef.current === requestKey) return;
    lastKeyRef.current = requestKey;
    const reqId = ++reqIdRef.current;

    async function fetchPlaces() {
      if (!placesLib) return;
      setSearching(true);
      setMapError(null);

      try {
        const fields = [
          'id',
          'displayName',
          'location',
          'formattedAddress',
          'googleMapsURI',
          'nationalPhoneNumber',
        ];

        const response = trimmedQuery
          ? await placesLib.Place.searchByText({
              textQuery: trimmedQuery,
              fields,
              locationBias: {
                center: { lat: centerLat, lng: centerLng },
                radius: 12000,
              },
              maxResultCount: 8,
            })
          : await placesLib.Place.searchNearby({
              fields,
              locationRestriction: {
                center: { lat: centerLat, lng: centerLng },
                radius: 6000,
              },
              includedPrimaryTypes: category === 'police' ? ['police'] : ['bank'],
              maxResultCount: 8,
            });

        if (reqId !== reqIdRef.current) return;

        const mapped: PlaceResultCard[] = (response.places ?? [])
          .filter((p: google.maps.places.Place) => Boolean(p.location))
          .map((p: google.maps.places.Place, idx: number) => ({
            id: p.id || `place-${idx}`,
            name: p.displayName || 'Official Location',
            address: p.formattedAddress || '',
            phone: p.nationalPhoneNumber || '',
            uri: p.googleMapsURI || '',
            lat: p.location!.lat(),
            lng: p.location!.lng(),
            category,
          }));

        setPlaces(mapped);
        setSelectedId(mapped[0]?.id ?? null);
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        const isQuota = checkQuotaErrorAndDispatch(err);
        setMapError(
          isQuota
            ? 'Google Maps Platform request quota has been reached for now.'
            : 'Unable to load nearby locations right now. Try selecting a city or checking your connection.'
        );
      } finally {
        if (reqId === reqIdRef.current) {
          setSearching(false);
        }
      }
    }

    void fetchPlaces();
  }, [placesLib, centerLat, centerLng, category, searchQuery, searchTrigger]);

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="rounded-xl border border-amber-400/30 bg-[#0A0B0D] p-6 text-sm text-amber-200">
        Interactive Google Map could not load right now. You can still use the official helpline{' '}
        <strong className="text-[#F4F3EE]">1930</strong>,{' '}
        <strong className="text-[#F4F3EE]">cybercrime.gov.in</strong>, or Maps Grounding suggestions
        below.
      </div>
    );
  }

  return (
    <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="h-[380px] sm:h-[420px] w-full overflow-hidden rounded-xl border border-white/15 bg-[#0A0B0D]">
          <GoogleMap
            defaultCenter={{ lat: centerLat, lng: centerLng }}
            defaultZoom={13}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <AdvancedMarker position={{ lat: centerLat, lng: centerLng }} title="Search Center">
              <Pin background="#FFFFFF" borderColor="#0A0B0D" glyphColor="#0A0B0D" scale={0.85} />
            </AdvancedMarker>

            {places.map((place) => (
              <MarkerItem
                key={place.id}
                place={place}
                selected={selectedId === place.id}
                onSelect={() => setSelectedId((prev) => (prev === place.id ? null : place.id))}
              />
            ))}
          </GoogleMap>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <h3 className="font-display text-base font-semibold text-[#F4F3EE]">
            {category === 'police' ? 'Nearby Police & Cyber Units' : 'Nearby Official Bank Branches'}
          </h3>
          {searching && <Loader2 className="h-4 w-4 animate-spin text-[#C8F135]" aria-hidden="true" />}
        </div>

        {mapError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{mapError}</span>
          </div>
        )}

        {!searching && !mapError && places.length === 0 && (
          <p className="mt-4 text-sm text-[#A4A6AC]">
            No matching places were returned in this immediate radius. Try another city or a custom
            search query.
          </p>
        )}

        <div className="mt-3 max-h-[365px] space-y-2.5 overflow-y-auto pr-1">
          {places.map((place) => {
            const active = selectedId === place.id;
            return (
              <div
                key={place.id}
                className={`rounded-lg border p-3.5 transition-colors ${
                  active
                    ? 'border-[#C8F135] bg-[#C8F135]/10'
                    : 'border-white/10 bg-[#0A0B0D] hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(place.id);
                    if (map) {
                      map.panTo({ lat: place.lat, lng: place.lng });
                      map.setZoom(15);
                    }
                  }}
                  className="w-full text-left"
                >
                  <p className="text-sm font-semibold text-[#F4F3EE]">{place.name}</p>
                  {place.address && (
                    <p className="mt-1 text-xs leading-relaxed text-[#A4A6AC]">{place.address}</p>
                  )}
                </button>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                  {place.phone && (
                    <a
                      href={`tel:${place.phone}`}
                      className="font-mono text-[#C8F135] hover:underline"
                    >
                      {place.phone}
                    </a>
                  )}
                  {place.uri && (
                    <a
                      href={place.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#D0D2D6] hover:text-[#C8F135]"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SupportMapPanel() {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [cityId, setCityId] = useState('bengaluru');
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: CITY_PRESETS[0].lat,
    lng: CITY_PRESETS[0].lng,
  });
  const [locationLabel, setLocationLabel] = useState('Bengaluru (Default View)');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [category, setCategory] = useState<'police' | 'bank'>('police');
  const [customInput, setCustomInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [searchTrigger, setSearchTrigger] = useState(0);

  // Gemini Google Maps Grounding state
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState<string | null>(null);
  const [groundingResult, setGroundingResult] = useState<MapsGroundingResult | null>(null);

  function handleSelectCity(id: string) {
    const preset = CITY_PRESETS.find((c) => c.id === id);
    if (!preset) return;
    setCityId(id);
    setCenter({ lat: preset.lat, lng: preset.lng });
    setLocationLabel(preset.label);
    setGeoError(null);
    setActiveSearchQuery('');
    setCustomInput('');
    setSearchTrigger((t) => t + 1);
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device.');
      return;
    }
    setGeoError(null);
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setCityId('custom');
        setCenter({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocationLabel('Your Current Device Location');
        setSearchTrigger((t) => t + 1);
      },
      () => {
        setGeoLoading(false);
        setGeoError(
          'Location permission was declined or timed out. Choose a city preset or search manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }

  async function handleMapsGroundedAdvice() {
    setGroundingError(null);
    setGroundingLoading(true);
    try {
      const prompt = customInput.trim()
        ? `Find official verification locations near (${locationLabel}) for: ${customInput.trim()}`
        : category === 'police'
          ? `Find nearby official police stations or cybercrime units near ${locationLabel} where a citizen can verify fraud claims in person.`
          : `Find nearby major bank branches near ${locationLabel} where a citizen can verify account or KYC alerts in person.`;

      const res = await verifyPlacesMapsApi({
        query: prompt,
        latitude: center.lat,
        longitude: center.lng,
      });
      setGroundingResult(res);
    } catch (err) {
      setGroundingError(
        err instanceof Error ? err.message : 'Unable to fetch Maps-grounded suggestions right now.'
      );
    } finally {
      setGroundingLoading(false);
    }
  }

  return (
    <section className="mt-10 rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>In-Person Verification & Support Locator</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#F4F3EE]">
            Find Official Police Stations & Bank Branches
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A4A6AC]">
            When a caller claims your account is compromised or threatens an arrest warrant, walk
            into a real branch or police station to verify independently. Informational locator
            only—for active financial fraud call <strong className="text-[#F4F3EE]">1930</strong> or
            emergency services <strong className="text-[#F4F3EE]">112</strong> directly.
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLoading}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F4F3EE] hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {geoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#C8F135]" aria-hidden="true" />
          ) : (
            <LocateFixed className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
          )}
          <span>{geoLoading ? 'Locating...' : 'Use My Location'}</span>
        </button>
      </div>

      {/* Controls: City selector, Category toggle, Custom search */}
      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0B0D] p-1">
            <button
              type="button"
              onClick={() => {
                setCategory('police');
                setActiveSearchQuery('');
                setSearchTrigger((t) => t + 1);
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === 'police'
                  ? 'bg-[#1B1F27] text-[#C8F135]'
                  : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Police & Cyber Units</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory('bank');
                setActiveSearchQuery('');
                setSearchTrigger((t) => t + 1);
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === 'bank'
                  ? 'bg-[#1B1F27] text-[#C8F135]'
                  : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bank Branches</span>
            </button>
          </div>

          <select
            aria-label="Select city area"
            value={cityId}
            onChange={(e) => handleSelectCity(e.target.value)}
            className="min-h-[40px] rounded-lg border border-white/15 bg-[#0A0B0D] px-3 py-2 text-xs font-medium text-[#F4F3EE] focus:border-[#C8F135] focus:outline-none"
          >
            {CITY_PRESETS.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
            {cityId === 'custom' && <option value="custom">Current Location</option>}
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveSearchQuery(customInput);
            setSearchTrigger((t) => t + 1);
          }}
          className="flex flex-1 max-w-md gap-2"
        >
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Search bank name, cyber police cell, or area..."
            aria-label="Search verification places"
            className="flex-1 rounded-lg border border-white/15 bg-[#0A0B0D] px-3.5 py-2 text-xs text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
          </button>
        </form>
      </div>

      {geoError && (
        <p role="status" className="mt-3 text-xs text-amber-300">
          {geoError}
        </p>
      )}

      {mapsApiKey ? (
        <APIProvider apiKey={mapsApiKey} libraries={['places', 'marker']} language="en" region="IN">
          <InteractiveMapInner
            centerLat={center.lat}
            centerLng={center.lng}
            category={category}
            searchQuery={activeSearchQuery}
            searchTrigger={searchTrigger}
          />
        </APIProvider>
      ) : (
        <div className="mt-5 rounded-xl border border-white/10 bg-[#0A0B0D] p-5 text-sm text-[#A4A6AC]">
          Interactive map key is not configured. Use the AI Maps Grounding button below or contact{' '}
          <strong className="text-[#F4F3EE]">1930</strong> directly.
        </div>
      )}

      {/* Gemini Google Maps Grounding Assistant */}
      <div className="mt-6 rounded-xl border border-white/10 bg-[#0A0B0D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Maps Grounding Suggestions</span>
            </div>
            <p className="mt-1 text-xs text-[#A4A6AC]">
              Ask Gemini with Google Maps Grounding for nearby verified offices and direct Maps
              links around {locationLabel}.
            </p>
          </div>

          <button
            type="button"
            disabled={groundingLoading}
            onClick={handleMapsGroundedAdvice}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/10 px-4 py-2 text-xs font-semibold text-[#C8F135] hover:bg-[#C8F135]/20 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {groundingLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <MapPin className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {groundingLoading ? 'Finding Grounded Places...' : 'Get Maps-Grounded Places'}
            </span>
          </button>
        </div>

        {groundingError && (
          <p role="alert" className="mt-3 text-xs text-red-300">
            {groundingError}
          </p>
        )}

        {groundingResult && (
          <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#E5E6EB]">
              {groundingResult.answerMarkdown}
            </p>

            {groundingResult.places.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {groundingResult.places.map((p, idx) => (
                  <div
                    key={`${p.uri}-${idx}`}
                    className="rounded-lg border border-white/10 bg-[#121418] p-4"
                  >
                    <a
                      href={p.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8F135] hover:underline"
                    >
                      <span>{p.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                    {p.reviewSnippets.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-[#A4A6AC]">
                        {p.reviewSnippets.map((snip, sIdx) => (
                          <li key={sIdx}>“{snip}”</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#7C7E85]">
        Location features integrate Google Maps Platform and are subject to Google Maps End User
        Terms of Service. Location access is optional and used only during your active lookup.
      </p>
    </section>
  );
}
