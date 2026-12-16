import { useEffect, useRef, useState } from 'react';
import { formatDateTime, formatRelativeTime } from '../lib/api';

const CITY_CENTERS = {
  muzaffarpur: { lat: 26.1209, lng: 85.3647 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  delhi: { lat: 28.6139, lng: 77.2090 },
  noida: { lat: 28.5355, lng: 77.3910 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  muzaffarnagar: { lat: 29.4727, lng: 77.7085 },
  agra: { lat: 27.1767, lng: 78.0081 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  prayagraj: { lat: 25.4358, lng: 81.8463 }
};

let googleMapsLoaderPromise = null;

function loadGoogleMapsApi(apiKey) {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (!apiKey || apiKey === 'your-google-maps-javascript-api-key') {
    return Promise.reject(new Error('MISSING_API_KEY'));
  }
  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-evijay-gmaps="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google?.maps));
      existing.addEventListener('error', () => reject(new Error('GMAPS_LOAD_FAILED')));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.evijayGmaps = 'true';
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error('GMAPS_LOAD_FAILED'));
      }
    };
    script.onerror = () => reject(new Error('GMAPS_LOAD_FAILED'));
    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getVehicleCoords(v) {
  const lat = Number(v.last_gps_lat ?? v.latest_location?.latitude);
  const lng = Number(v.last_gps_lng ?? v.latest_location?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

function buildInfoWindowHtml(v, gpsDetailLevel) {
  const status = v.gps_freshness?.status || 'UNAVAILABLE';
  const badgeBg = status === 'ONLINE' ? '#E6F4EC' : status === 'STALE' ? '#FEF3E2' : '#F3EAF0';
  const badgeColor = status === 'ONLINE' ? '#2E8B57' : status === 'STALE' ? '#B86E12' : '#806A7B';
  const statusLabel = status === 'ONLINE' ? 'LIVE GPS' : status === 'STALE' ? 'STALE GPS' : 'GPS Unavailable';
  const vehicleNumber = v.registration_number || v.masked_identifier || v.vehicle_code;
  const catLabel = v.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : 'E-Rickshaw';
  const spacesText = Array.isArray(v.ad_spaces || v.active_ad_spaces) && (v.ad_spaces || v.active_ad_spaces).length > 0
    ? (v.ad_spaces || v.active_ad_spaces).join(', ')
    : '';
  const coords = getVehicleCoords(v);

  return `
    <div style="font-family:system-ui,-apple-system,sans-serif;min-width:230px;max-width:290px;color:#302331;font-size:12px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
        <strong style="font-size:13px;color:#3D1D35;">${escapeHtml(vehicleNumber)}</strong>
        <span style="padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;background:${badgeBg};color:${badgeColor};">${escapeHtml(statusLabel)}</span>
      </div>
      <div style="color:#806A7B;margin-bottom:4px;">Code: <strong>${escapeHtml(v.vehicle_code)}</strong> • ${escapeHtml(catLabel)}</div>
      ${v.partner_name ? `<div><strong>Driver:</strong> ${escapeHtml(v.partner_name)}</div>` : ''}
      ${v.partner_mobile ? `<div><strong>Mobile:</strong> ${escapeHtml(v.partner_mobile)}</div>` : ''}
      <div><strong>Location:</strong> ${escapeHtml(v.operating_zone || 'City Route')}, ${escapeHtml(v.city || '—')}</div>
      ${gpsDetailLevel !== 'AREA_ONLY' && coords ? `<div style="color:#806A7B;font-size:11px;">Coords: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}${v.last_gps_speed ? ` • ${Number(v.last_gps_speed).toFixed(0)} km/h` : ''}</div>` : ''}
      ${v.active_campaign_name ? `<div style="margin-top:4px;"><strong>Active Ad:</strong> ${escapeHtml(v.active_campaign_name)}${v.active_client_name ? ` (${escapeHtml(v.active_client_name)})` : ''}</div>` : ''}
      ${spacesText ? `<div style="color:#542B4B;"><strong>Spaces:</strong> ${escapeHtml(spacesText)}</div>` : ''}
      ${v.today_distance_km !== undefined && v.today_distance_km !== null ? `<div style="margin-top:4px;color:#542B4B;"><strong>Today Travelled (1 Day):</strong> ${Number(v.today_distance_km || 0).toFixed(2)} km</div>` : ''}
      <div style="margin-top:6px;padding-top:5px;border-top:1px solid #EADDE5;color:#806A7B;font-size:11px;">
        <div><strong>Last Location Update:</strong> ${escapeHtml(v.last_gps_at ? formatDateTime(v.last_gps_at) : 'GPS Unavailable')}</div>
        <div><strong>Last Active Time:</strong> ${escapeHtml(formatRelativeTime(v.last_gps_at))}</div>
      </div>
    </div>
  `;
}

/**
 * Google Maps Platform Live Vehicle Tracking & Saved Route Map:
 * 1) Real-time multi-vehicle markers updated automatically via Socket.IO / polling
 * 2) Clickable markers with InfoWindow (Vehicle Number, Driver, Mobile, Location Details, Last Update & Active Time)
 * 3) Saved GPS route Polyline & privacy Zone-Only Circle mode (never falls back to another map library)
 */
import { APP_ENV } from '../lib/env';

export default function RouteMap({
  vehicles = [],
  routePoints = [],
  gaps = [],
  routeDistanceKm = null,
  gpsDetailLevel = 'PRECISE',
  cityHint = '',
  height = 380,
  onSelectVehicle = null,
  selectedVehicleId = null
}) {
  const apiKey = APP_ENV.googleMapsApiKey;
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const overlaysRef = useRef([]);
  const infoWindowRef = useRef(null);
  const markersByVehicleIdRef = useRef(new Map());
  const onSelectRef = useRef(onSelectVehicle);
  const lastViewKeyRef = useRef('');
  const [mapsReady, setMapsReady] = useState(Boolean(typeof window !== 'undefined' && window.google?.maps));
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    onSelectRef.current = onSelectVehicle;
  }, [onSelectVehicle]);

  useEffect(() => {
    if (gpsDetailLevel === 'DISABLED') return undefined;
    let cancelled = false;

    loadGoogleMapsApi(apiKey)
      .then(() => {
        if (!cancelled) {
          setMapsReady(true);
          setLoadError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMapsReady(false);
          setLoadError(err.message === 'MISSING_API_KEY' ? 'MISSING_API_KEY' : 'GMAPS_LOAD_FAILED');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, gpsDetailLevel]);

  // Initialize Google Map once SDK is ready
  useEffect(() => {
    if (!mapsReady || gpsDetailLevel === 'DISABLED' || !containerRef.current || mapRef.current) return;
    const gmaps = window.google.maps;
    const center = CITY_CENTERS[String(cityHint || '').toLowerCase()] || CITY_CENTERS.lucknow;

    mapRef.current = new gmaps.Map(containerRef.current, {
      center,
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true
    });
    infoWindowRef.current = new gmaps.InfoWindow();
    const markersMap = markersByVehicleIdRef.current;

    return () => {
      overlaysRef.current.forEach((ov) => ov.setMap(null));
      overlaysRef.current = [];
      markersMap.clear();
      if (infoWindowRef.current) infoWindowRef.current.close();
      mapRef.current = null;
    };
  }, [mapsReady, gpsDetailLevel, cityHint]);

  // Render / refresh markers & routes smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapsReady || gpsDetailLevel === 'DISABLED') return;
    const gmaps = window.google.maps;

    overlaysRef.current.forEach((ov) => ov.setMap(null));
    overlaysRef.current = [];
    markersByVehicleIdRef.current.clear();

    const bounds = new gmaps.LatLngBounds();
    let hasBoundsPoints = false;

    if (routePoints.length > 0) {
      if (gpsDetailLevel === 'AREA_ONLY') {
        routePoints.forEach((pt) => {
          const lat = Number(pt.latitude);
          const lng = Number(pt.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
          const circle = new gmaps.Circle({
            map,
            center: { lat, lng },
            radius: 900,
            strokeColor: '#E87963',
            strokeOpacity: 0.85,
            strokeWeight: 1.5,
            fillColor: '#E87963',
            fillOpacity: 0.14
          });
          circle.addListener('click', () => {
            infoWindowRef.current?.setContent(
              `<div style="font-size:12px;"><strong>${escapeHtml(pt.area_label || 'Operating Zone')}</strong><br/>${escapeHtml(formatDateTime(pt.recorded_at))}</div>`
            );
            infoWindowRef.current?.setPosition({ lat, lng });
            infoWindowRef.current?.open(map);
          });
          overlaysRef.current.push(circle);
          bounds.extend({ lat, lng });
          hasBoundsPoints = true;
        });
      } else {
        const pathCoords = routePoints
          .filter((pt) => Number.isFinite(Number(pt.latitude)) && Number.isFinite(Number(pt.longitude)))
          .map((pt) => ({ lat: Number(pt.latitude), lng: Number(pt.longitude) }));

        pathCoords.forEach((c) => {
          bounds.extend(c);
          hasBoundsPoints = true;
        });

        if (pathCoords.length > 1) {
          const poly = new gmaps.Polyline({
            map,
            path: pathCoords,
            geodesic: true,
            strokeColor: '#542B4B',
            strokeOpacity: 0.9,
            strokeWeight: 4
          });
          overlaysRef.current.push(poly);

          const startMarker = new gmaps.Marker({
            map,
            position: pathCoords[0],
            title: `Start: ${formatDateTime(routePoints[0].recorded_at)}`,
            icon: {
              path: gmaps.SymbolPath.CIRCLE,
              scale: 6,
              fillColor: '#3D1D35',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2
            }
          });
          overlaysRef.current.push(startMarker);

          const latestPt = routePoints[routePoints.length - 1];
          const latestMarker = new gmaps.Marker({
            map,
            position: pathCoords[pathCoords.length - 1],
            title: `Current (${Number(latestPt.speed || 0).toFixed(0)} km/h)`,
            icon: {
              path: gmaps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#2E8B57',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2.5
            }
          });
          latestMarker.addListener('click', () => {
            infoWindowRef.current?.setContent(
              `<div style="font-size:12px;"><strong>Current Position</strong><br/>Speed: ${Number(latestPt.speed || 0).toFixed(1)} km/h<br/>Updated: ${escapeHtml(formatDateTime(latestPt.recorded_at))}</div>`
            );
            infoWindowRef.current?.open(map, latestMarker);
          });
          overlaysRef.current.push(latestMarker);
        }
      }
    }

    vehicles.forEach((v) => {
      const coords = getVehicleCoords(v);
      if (!coords) return;
      const vid = String(v.id || v.vehicle_id || v.vehicle_code);
      bounds.extend(coords);
      hasBoundsPoints = true;

      if (gpsDetailLevel === 'AREA_ONLY') {
        const zoneCircle = new gmaps.Circle({
          map,
          center: coords,
          radius: 1000,
          strokeColor: '#E87963',
          strokeOpacity: 0.75,
          strokeWeight: 1.5,
          fillColor: '#E87963',
          fillOpacity: 0.12
        });
        overlaysRef.current.push(zoneCircle);
      }

      const status = v.gps_freshness?.status || 'UNAVAILABLE';
      const fillColor = status === 'ONLINE' ? '#2E8B57' : status === 'STALE' ? '#F4A340' : '#806A7B';
      const isSelected = Boolean(selectedVehicleId) && String(selectedVehicleId) === vid;

      const marker = new gmaps.Marker({
        map,
        position: coords,
        title: `${v.registration_number || v.vehicle_code}${v.partner_name ? ` — ${v.partner_name}` : ''}`,
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: isSelected ? 11 : 8.5,
          fillColor,
          fillOpacity: 1,
          strokeColor: isSelected ? '#542B4B' : '#ffffff',
          strokeWeight: isSelected ? 3 : 2
        },
        label: {
          text: String(v.vehicle_code || ''),
          color: '#302331',
          fontSize: '10px',
          fontWeight: '700'
        },
        zIndex: isSelected ? 100 : status === 'ONLINE' ? 50 : 10
      });

      marker.addListener('click', () => {
        infoWindowRef.current?.setContent(buildInfoWindowHtml(v, gpsDetailLevel));
        infoWindowRef.current?.open(map, marker);
        if (onSelectRef.current) onSelectRef.current(v);
      });

      overlaysRef.current.push(marker);
      markersByVehicleIdRef.current.set(vid, { marker, vehicle: v });
    });

    const viewKey = `${cityHint}|${vehicles.map((v) => v.id || v.vehicle_id).join(',')}|${routePoints.length > 0 ? 'route' : 'fleet'}`;
    if (viewKey !== lastViewKeyRef.current) {
      lastViewKeyRef.current = viewKey;
      if (hasBoundsPoints) {
        map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
        const listener = gmaps.event.addListenerOnce(map, 'idle', () => {
          if (map.getZoom() > 15) map.setZoom(15);
        });
        void listener;
      } else if (cityHint && CITY_CENTERS[String(cityHint).toLowerCase()]) {
        map.setCenter(CITY_CENTERS[String(cityHint).toLowerCase()]);
        map.setZoom(12);
      }
    }
  }, [vehicles, routePoints, gpsDetailLevel, selectedVehicleId, cityHint, mapsReady]);

  if (gpsDetailLevel === 'DISABLED') {
    return (
      <div style={{
        height,
        borderRadius: 12,
        border: '1px dashed var(--input-border)',
        background: 'var(--surface-muted)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        color: 'var(--text-muted)',
        textAlign: 'center'
      }}>
        <strong>GPS Location Sharing Disabled for Client Policy</strong>
        <p style={{ margin: '6px 0 0', fontSize: 13 }}>
          Admin has configured this client account with location detail level: DISABLED.
        </p>
      </div>
    );
  }

  const unavailableVehicles = vehicles.filter((v) => {
    const status = v.gps_freshness?.status || 'UNAVAILABLE';
    return status === 'UNAVAILABLE' || !getVehicleCoords(v);
  });

  return (
    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--surface-muted)' }}>
      <div className="route-map-legend" style={{
        padding: '8px 12px',
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        fontSize: 11,
        fontWeight: 600,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10
      }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--success)' }}>● Live GPS ({vehicles.filter((v) => v.gps_freshness?.status === 'ONLINE').length})</span>
          <span style={{ color: 'var(--warning)' }}>● Stale ({vehicles.filter((v) => v.gps_freshness?.status === 'STALE').length})</span>
          <span style={{ color: 'var(--text-muted)' }}>● Unavailable ({unavailableVehicles.length})</span>
          {routePoints.length > 1 && gpsDetailLevel !== 'AREA_ONLY' && (
            <span style={{ color: 'var(--primary)' }}>━ Saved Route Path ({routePoints.length} pts)</span>
          )}
          {routeDistanceKm !== null && routeDistanceKm !== undefined && (
            <span style={{ color: 'var(--accent-coral)' }}>🛣️ Distance: {Number(routeDistanceKm).toFixed(2)} km</span>
          )}
          {gpsDetailLevel === 'AREA_ONLY' && (
            <span className="badge badge-blue">Zone-Only Privacy Mode</span>
          )}
        </div>
        <span style={{ color: 'var(--primary)', fontWeight: 700 }}>Google Maps Platform</span>
      </div>

      {loadError ? (
        <div style={{ minHeight: height, padding: 16, background: 'var(--surface-muted)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{
            padding: '10px 14px',
            borderRadius: 10,
            border: '1px solid var(--info-border)',
            background: 'var(--info-bg)',
            color: 'var(--info-text)',
            fontSize: 12.5
          }}>
            <strong>
              {loadError === 'MISSING_API_KEY'
                ? 'Google Maps API Key Required (VITE_GOOGLE_MAPS_API_KEY)'
                : 'Google Maps JavaScript API could not load (check API key or network)'}
            </strong>
            <div style={{ marginTop: 4, color: 'var(--text-muted)' }}>
              Set <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>Frontend/.env</code> with HTTP referrer restrictions enabled in Google Cloud Console. Live Socket.IO vehicle telemetry below continues updating automatically:
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
            {vehicles.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>No vehicles match the current map filters.</div>
            ) : (
              vehicles.map((v) => {
                const status = v.gps_freshness?.status || 'UNAVAILABLE';
                const coords = getVehicleCoords(v);
                const badgeClass = status === 'ONLINE' ? 'badge-green' : status === 'STALE' ? 'badge-amber' : 'badge-slate';
                const isSelected = Boolean(selectedVehicleId) && String(selectedVehicleId) === String(v.id || v.vehicle_id);
                return (
                  <div
                    key={v.id || v.vehicle_id || v.vehicle_code}
                    onClick={() => onSelectVehicle && onSelectVehicle(v)}
                    style={{
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: 10,
                      padding: '10px 12px',
                      cursor: onSelectVehicle ? 'pointer' : 'default',
                      fontSize: 12
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong>{v.registration_number || v.masked_identifier || v.vehicle_code}</strong>
                      <span className={`badge ${badgeClass}`}>{status === 'ONLINE' ? 'LIVE' : status}</span>
                    </div>
                    <div style={{ color: 'var(--text-muted)', marginTop: 3 }}>
                      {v.vehicle_code} • {v.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : 'E-Rickshaw'}
                    </div>
                    {v.partner_name && (
                      <div style={{ marginTop: 4 }}>
                        Driver: <strong>{v.partner_name}</strong>{v.partner_mobile ? ` (${v.partner_mobile})` : ''}
                      </div>
                    )}
                    <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                      {v.operating_zone || 'City Route'}, {v.city || '—'}
                      {gpsDetailLevel !== 'AREA_ONLY' && coords ? ` (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : ''}
                    </div>
                    {v.today_distance_km !== undefined && v.today_distance_km !== null && (
                      <div style={{ marginTop: 4, fontSize: 11.5, fontWeight: 700, color: 'var(--primary-mauve)' }}>
                        🛣️ Today Travelled: {Number(v.today_distance_km || 0).toFixed(2)} km
                      </div>
                    )}
                    <div style={{ marginTop: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                      Update: {v.last_gps_at ? formatDateTime(v.last_gps_at) : 'GPS Unavailable'} • {formatRelativeTime(v.last_gps_at)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div ref={containerRef} className="route-map-canvas" style={{ width: '100%', height }} />
      )}

      {unavailableVehicles.length > 0 && !loadError && (
        <div style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', padding: '8px 12px', fontSize: 11.5, color: 'var(--text-muted)' }}>
          <strong>GPS Unavailable / Offline ({unavailableVehicles.length}):</strong>{' '}
          {unavailableVehicles.slice(0, 6).map((v, i) => (
            <span key={v.id || v.vehicle_id || i}>
              {i > 0 ? ' • ' : ''}
              {v.registration_number || v.masked_identifier || v.vehicle_code}
              {v.partner_name ? ` (${v.partner_name})` : ''}
              {' '}— {formatRelativeTime(v.last_gps_at)}
            </span>
          ))}
          {unavailableVehicles.length > 6 ? ` +${unavailableVehicles.length - 6} more` : ''}
        </div>
      )}

      {gaps.length > 0 && (
        <div style={{ background: 'var(--warning-bg)', borderTop: '1px solid var(--warning)', padding: '8px 12px', fontSize: 12, color: 'var(--warning-text)' }}>
          <strong>Tracking Gaps Detected ({gaps.length}):</strong>{' '}
          {gaps.map((g, i) => (
            <span key={i}>
              {i > 0 ? ' | ' : ''}
              {g.duration_minutes} min gap ({formatDateTime(g.from_time)} → {formatDateTime(g.to_time)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
