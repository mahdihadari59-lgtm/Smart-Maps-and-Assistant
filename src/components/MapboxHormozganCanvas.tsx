/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { ComputedRoutePlan, GeoRecord } from '../types/geo.ts';
import {
  ACCIDENT_RISK_META,
  type HormozganAccidentAxis2025,
} from '../data/hormozganAccidents2025.ts';
import {
  TRAFFIC_REPORT_TYPE_META,
  type TrafficReport,
} from '../types/trafficReport.ts';
import type { VoiceReport } from '../types/voiceReport.ts';

export interface LiveTrafficCorridorFeature {
  id: string;
  nameFa: string;
  zone: string;
  coords: Array<[number, number]>; // [lat, lon]
  density: number;
  speedKmh: number;
  color: string;
}

interface MapboxHormozganCanvasProps {
  accessToken: string;
  mapStyle: 'standard' | 'satellite' | 'terrain';
  records: GeoRecord[];
  selectedId: number | null;
  onSelectRecord: (record: GeoRecord) => void;
  activeRoute: ComputedRoutePlan | null;
  showTrafficHeatmap: boolean;
  corridors: LiveTrafficCorridorFeature[];
  reports: TrafficReport[];
  selectedReportId: string | null;
  onSelectReport: (report: TrafficReport) => void;
  reportMode: boolean;
  pendingPin: { lat: number; lon: number } | null;
  onPickCoordinate: (lat: number, lon: number) => void;
  focusTarget: { lat: number; lon: number; zoom: number; nonce: number } | null;
  showAccidents2025?: boolean;
  accidentAxes?: HormozganAccidentAxis2025[];
  onSelectAccidentAxis?: (axis: HormozganAccidentAxis2025) => void;
  showVoiceLayer?: boolean;
  voiceReports?: VoiceReport[];
  onSelectVoiceReport?: (report: VoiceReport) => void;
}

const STYLE_URLS: Record<'standard' | 'satellite' | 'terrain', string> = {
  standard: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
  terrain: 'mapbox://styles/mapbox/outdoors-v12',
};

interface LineFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: Record<string, string | number>;
    geometry: {
      type: 'LineString';
      coordinates: Array<[number, number]>;
    };
  }>;
}

function buildCorridorsGeoJson(
  corridors: LiveTrafficCorridorFeature[]
): LineFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: corridors.map((c) => ({
      type: 'Feature',
      properties: {
        id: c.id,
        nameFa: c.nameFa,
        density: c.density,
        speedKmh: c.speedKmh,
        color: c.color,
      },
      geometry: {
        type: 'LineString',
        coordinates: c.coords.map(([lat, lon]) => [lon, lat]),
      },
    })),
  };
}

function buildRouteGeoJson(
  activeRoute: ComputedRoutePlan | null
): LineFeatureCollection {
  if (!activeRoute || activeRoute.polyline.length < 2) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: activeRoute.polyline.map(([lat, lon]) => [lon, lat]),
        },
      },
    ],
  };
}

function buildAccidentAxesGeoJson(
  axes: HormozganAccidentAxis2025[]
): LineFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: axes.map((axis) => ({
      type: 'Feature',
      properties: {
        id: axis.id,
        nameFa: axis.nameFa,
        color: ACCIDENT_RISK_META[axis.riskLevel].color,
      },
      geometry: {
        type: 'LineString',
        coordinates: axis.coords.map(([lat, lon]) => [lon, lat]),
      },
    })),
  };
}

function getReportGlyph(report: TrafficReport): string {
  switch (report.type) {
    case 'accident':
      return '!';
    case 'crisis':
      return '‼';
    case 'speed_trap':
      return '◎';
    case 'road_closure':
      return '×';
    default:
      return String(Math.min(report.confirmations, 9));
  }
}

export function MapboxHormozganCanvas({
  accessToken,
  mapStyle,
  records,
  selectedId,
  onSelectRecord,
  activeRoute,
  showTrafficHeatmap,
  corridors,
  reports,
  selectedReportId,
  onSelectReport,
  reportMode,
  pendingPin,
  onPickCoordinate,
  focusTarget,
  showAccidents2025 = false,
  accidentAxes = [],
  onSelectAccidentAxis,
  showVoiceLayer = true,
  voiceReports = [],
  onSelectVoiceReport,
}: MapboxHormozganCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const reportMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const accidentMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const voiceMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const pendingMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const reportModeRef = useRef(reportMode);
  const onPickRef = useRef(onPickCoordinate);
  reportModeRef.current = reportMode;
  onPickRef.current = onPickCoordinate;

  const syncCustomLayers = (map: mapboxgl.Map) => {
    if (!map.isStyleLoaded()) return;

    const trafficSourceId = 'hdp-traffic-corridors';
    const trafficData = buildCorridorsGeoJson(corridors);
    const existingTrafficSource = map.getSource(trafficSourceId) as
      | mapboxgl.GeoJSONSource
      | undefined;

    if (existingTrafficSource) {
      existingTrafficSource.setData(trafficData);
    } else {
      map.addSource(trafficSourceId, {
        type: 'geojson',
        data: trafficData,
      });
      map.addLayer({
        id: 'hdp-traffic-glow',
        type: 'line',
        source: trafficSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 18,
          'line-blur': 10,
          'line-opacity': showTrafficHeatmap ? 0.55 : 0,
        },
      });
      map.addLayer({
        id: 'hdp-traffic-core',
        type: 'line',
        source: trafficSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 4.5,
          'line-opacity': showTrafficHeatmap ? 0.92 : 0,
        },
      });
    }

    if (map.getLayer('hdp-traffic-glow')) {
      map.setPaintProperty('hdp-traffic-glow', 'line-opacity', showTrafficHeatmap ? 0.55 : 0);
    }
    if (map.getLayer('hdp-traffic-core')) {
      map.setPaintProperty('hdp-traffic-core', 'line-opacity', showTrafficHeatmap ? 0.92 : 0);
    }

    const routeSourceId = 'hdp-active-route';
    const routeData = buildRouteGeoJson(activeRoute);
    const existingRouteSource = map.getSource(routeSourceId) as
      | mapboxgl.GeoJSONSource
      | undefined;
    if (existingRouteSource) {
      existingRouteSource.setData(routeData);
    } else {
      map.addSource(routeSourceId, { type: 'geojson', data: routeData });
      map.addLayer({
        id: 'hdp-route-line',
        type: 'line',
        source: routeSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#0f766e',
          'line-width': 4,
          'line-dasharray': [2, 1.5],
        },
      });
    }

    const accidentSourceId = 'hdp-accidents-2025';
    const accidentData = buildAccidentAxesGeoJson(accidentAxes);
    const existingAccidentSource = map.getSource(accidentSourceId) as
      | mapboxgl.GeoJSONSource
      | undefined;
    if (existingAccidentSource) {
      existingAccidentSource.setData(accidentData);
    } else {
      map.addSource(accidentSourceId, { type: 'geojson', data: accidentData });
      map.addLayer({
        id: 'hdp-accidents-2025-line',
        type: 'line',
        source: accidentSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 5,
          'line-dasharray': [2, 1.2],
          'line-opacity': showAccidents2025 ? 0.85 : 0,
        },
      });
    }
    if (map.getLayer('hdp-accidents-2025-line')) {
      map.setPaintProperty(
        'hdp-accidents-2025-line',
        'line-opacity',
        showAccidents2025 ? 0.85 : 0
      );
    }
  };

  useEffect(() => {
    if (!containerRef.current) return;
    mapboxgl.accessToken = accessToken;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: STYLE_URLS[mapStyle],
      center: [56.2666, 27.1832],
      zoom: 11.2,
      attributionControl: true,
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'bottom-right');

    map.on('load', () => {
      syncCustomLayers(map);
    });

    map.on('style.load', () => {
      syncCustomLayers(map);
    });

    map.on('click', (e) => {
      if (reportModeRef.current) {
        onPickRef.current(
          Number(e.lngLat.lat.toFixed(5)),
          Number(e.lngLat.lng.toFixed(5))
        );
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      reportMarkersRef.current.forEach((m) => m.remove());
      accidentMarkersRef.current.forEach((m) => m.remove());
      voiceMarkersRef.current.forEach((m) => m.remove());
      pendingMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // Initialize map once per token
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(STYLE_URLS[mapStyle]);
  }, [mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.isStyleLoaded()) {
      syncCustomLayers(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTrafficHeatmap, corridors, activeRoute, showAccidents2025, accidentAxes]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.flyTo({
      center: [focusTarget.lon, focusTarget.lat],
      zoom: focusTarget.zoom,
      duration: 900,
    });
  }, [focusTarget]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = reportMode ? 'crosshair' : '';
  }, [reportMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = records.slice(0, 80).map((rec) => {
      const el = document.createElement('button');
      el.type = 'button';
      const isSelected = rec.id === selectedId;
      el.className = isSelected
        ? 'w-4 h-4 rounded-full bg-teal-700 border-2 border-white ring-4 ring-teal-500/40 cursor-pointer'
        : 'w-3 h-3 rounded-full bg-teal-600 border-2 border-white shadow cursor-pointer';
      el.setAttribute('aria-label', rec.name);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectRecord(rec);
      });
      return new mapboxgl.Marker({ element: el }).setLngLat([rec.lon, rec.lat]).addTo(map);
    });
  }, [records, selectedId, onSelectRecord]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    reportMarkersRef.current.forEach((m) => m.remove());
    reportMarkersRef.current = reports.map((report) => {
      const meta = TRAFFIC_REPORT_TYPE_META[report.type];
      const isSelected = report.id === selectedReportId;
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${meta.labelFa}: ${report.title}`);
      el.style.backgroundColor = meta.color;
      el.className = isSelected
        ? 'w-6 h-6 rounded-full border-2 border-white ring-4 ring-red-500/40 shadow-lg flex items-center justify-center text-[10px] font-bold text-white cursor-pointer'
        : 'w-5 h-5 rounded-full border-2 border-white shadow-md flex items-center justify-center text-[9px] font-bold text-white cursor-pointer';
      el.textContent = getReportGlyph(report);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectReport(report);
      });
      return new mapboxgl.Marker({ element: el })
        .setLngLat([report.lon, report.lat])
        .addTo(map);
    });
  }, [reports, selectedReportId, onSelectReport]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    accidentMarkersRef.current.forEach((m) => m.remove());
    accidentMarkersRef.current = [];
    if (!showAccidents2025) return;

    accidentMarkersRef.current = accidentAxes.map((axis) => {
      const meta = ACCIDENT_RISK_META[axis.riskLevel];
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${axis.nameFa}: ${axis.incidents2025}`);
      el.style.backgroundColor = meta.color;
      el.className =
        'px-1.5 h-5 rounded-full border-2 border-white shadow-md flex items-center justify-center text-[9px] font-bold text-white cursor-pointer';
      el.textContent = String(axis.incidents2025);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectAccidentAxis?.(axis);
      });
      return new mapboxgl.Marker({ element: el })
        .setLngLat([axis.hotspot.lon, axis.hotspot.lat])
        .addTo(map);
    });
  }, [showAccidents2025, accidentAxes, onSelectAccidentAxis]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    voiceMarkersRef.current.forEach((m) => m.remove());
    voiceMarkersRef.current = [];
    if (!showVoiceLayer) return;

    voiceMarkersRef.current = voiceReports.map((report) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `گزارش صوتی: ${report.title}`);
      el.className =
        'w-6 h-6 rounded-full bg-purple-700 border-2 border-white ring-4 ring-fuchsia-500/40 shadow-lg flex items-center justify-center text-[10px] font-bold text-white cursor-pointer';
      el.textContent = '♪';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectVoiceReport?.(report);
      });
      return new mapboxgl.Marker({ element: el })
        .setLngLat([report.lon, report.lat])
        .addTo(map);
    });
  }, [showVoiceLayer, voiceReports, onSelectVoiceReport]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pendingMarkerRef.current?.remove();
    pendingMarkerRef.current = null;
    if (pendingPin) {
      const el = document.createElement('div');
      el.className = 'w-5 h-5 rounded-full bg-slate-900 border-2 border-amber-400 ring-4 ring-amber-400/40 shadow-lg';
      pendingMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat([pendingPin.lon, pendingPin.lat])
        .addTo(map);
    }
  }, [pendingPin]);

  return (
    <div
      ref={containerRef}
      data-testid="mapbox-hormozgan-canvas"
      className="w-full h-full min-h-[360px]"
    />
  );
}
