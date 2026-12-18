import React, { useState } from 'react';
import { Compass, ExternalLink, MapPin, ShieldAlert, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { safeExternalHref } from '../../lib/validation';
import { api } from '../../services/api';
import { NearbyPlace } from '../../types/perceva';

export const NavigateModule: React.FC = () => {
  const { speak, announce } = useAccessibility();
  const [coords, setCoords] = useState<{ lat: number; lon: number; accuracy: number } | null>(null);
  const [destination, setDestination] = useState('');
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [sourceNote, setSourceNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError('Location services are not available in this browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        };
        setCoords(nextCoords);
        announce('Location received. Looking up nearby mapped landmarks.');
        try {
          const data = await api.nearbyPlaces(nextCoords.lat, nextCoords.lon);
          setPlaces(data.places);
          setSourceNote(data.source);
          if (data.places.length > 0) {
            const top = data.places[0];
            speak(`Found ${data.places.length} nearby mapped places. Closest is ${top.name}, about ${top.distanceMeters} meters away.`);
          } else {
            speak('Location found, but no nearby mapped landmarks were returned within 500 meters.');
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not load nearby landmarks.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError('Location permission was denied or unavailable. Enable location access to search nearby landmarks.');
        announce('Location permission denied or unavailable.', 'assertive');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const mapsLink =
    destination.trim().length > 0
      ? safeExternalHref(
          `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination.trim())}${
            coords ? `&origin=${coords.lat},${coords.lon}` : ''
          }&travelmode=walking`
        )
      : null;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Navigate · Accessible Wayfinding Support</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Nearby landmarks &amp; walking links</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Uses explicit one-time browser location permission and OpenStreetMap community data to surface nearby places, entrances, and crossings. PERCEVA never fabricates ramps, elevators, or safe routes.
        </p>
      </div>

      <div className="rounded-2xl border border-amber-400/35 bg-amber-950/35 p-4 flex items-start gap-3 text-sm text-amber-100">
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
        <p>
          Supplementary navigation tool only — not a certified mobility device. Never cross streets or enter traffic based solely on AI or map data. Always use your white cane, guide dog, and standard orientation skills.
        </p>
      </div>

      <section className="perceva-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={requestLocation}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-45 cursor-pointer min-h-[44px]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Finding Location...' : 'Allow Location & Find Nearby'}
          </button>

          {coords && (
            <span className="text-sm text-[#A6B1AB] tabular-nums">
              {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)} (±{coords.accuracy}m)
            </span>
          )}
        </div>

        <div className="pt-4 border-t border-[#A7F3C5]/12 space-y-3">
          <label htmlFor="nav-destination" className="text-sm text-[#A6B1AB] block">
            Open walking directions in your maps app
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="nav-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Enter destination address or place name"
              className="flex-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-4 py-2.5 text-sm text-[#F7FAF8] placeholder:text-[#A6B1AB]/70 min-h-[44px]"
            />
            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#A7F3C5]/30 text-[#A7F3C5] text-sm font-medium hover:bg-[#164B38] whitespace-nowrap min-h-[44px]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Open Walking Route
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Nearby Mapped Landmarks (within 500m)</h3>
          {sourceNote && <span className="text-xs text-[#A6B1AB]">{sourceNote}</span>}
        </div>

        {places.length === 0 ? (
          <p className="text-sm text-[#A6B1AB]">
            {coords
              ? 'No mapped landmarks were found within 500 meters.'
              : 'Grant one-time location access above to query nearby landmarks.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {places.map((p) => {
              const summary = `${p.name}, mapped ${p.kind}, approximately ${p.distanceMeters} meters away.${
                p.wheelchairNote ? ` Wheelchair tag: ${p.wheelchairNote}.` : ''
              }${p.tactilePaving ? ` Tactile paving tag: ${p.tactilePaving}.` : ''}`;
              return (
                <li key={p.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-base font-medium text-[#F7FAF8]">{p.name}</p>
                    <p className="text-xs text-[#A6B1AB] tabular-nums">
                      {p.kind} · ~{p.distanceMeters}m
                      {p.wheelchairNote ? ` · wheelchair: ${p.wheelchairNote}` : ''}
                      {p.tactilePaving ? ` · tactile paving: ${p.tactilePaving}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(summary)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#A7F3C5]/25 text-xs font-medium text-[#A7F3C5] hover:bg-[#164B38] cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Read Info
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
