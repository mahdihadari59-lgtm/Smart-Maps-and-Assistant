/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BANDAR_ABBAS_BOUNDS,
  BANDAR_ABBAS_NODES,
  BANDAR_ABBAS_ROAD_EDGES,
  ROAD_CLASS_META,
  TRAFFIC_FLOW_META,
  type BandarAbbasNode,
  type BandarAbbasRoadEdge,
  type TrafficFlowLevel,
} from '../data/bandarAbbasStreets.ts';
import { haversineDistanceKm } from './routingEngine.ts';
import { toPersianDigits } from './shamsiCalendar.ts';

export type UrbanRouteMode = 'fastest' | 'shortest' | 'avoid_traffic' | 'avoid_alleys';
export type TrafficScheduleMode = 'live' | 'morning' | 'evening' | 'night';

export interface CityRouteSegment {
  edge: BandarAbbasRoadEdge;
  fromNode: BandarAbbasNode;
  toNode: BandarAbbasNode;
  distanceKm: number;
  durationMin: number;
  flow: TrafficFlowLevel;
  effectiveSpeedKmh: number;
  instructionFa: string;
}

export interface CityRoutePlan {
  origin: BandarAbbasNode;
  destination: BandarAbbasNode;
  mode: UrbanRouteMode;
  schedule: TrafficScheduleMode;
  nodes: BandarAbbasNode[];
  segments: CityRouteSegment[];
  totalDistanceKm: number;
  totalDurationMin: number;
  avgSpeedKmh: number;
  alleySegmentsCount: number;
  estimatedFuelLiters: number;
  overallFlow: TrafficFlowLevel;
}

export type CruiseStatusKind = 'off' | 'below' | 'on_target' | 'over_cruise' | 'over_limit';

export interface CruiseControlEvaluation {
  status: CruiseStatusKind;
  labelFa: string;
  spokenText: string | null;
  excessLimitKmh: number;
  excessCruiseKmh: number;
  recommendedGearFa: string;
  alleyWarningFa: string | null;
  isUrgent: boolean;
}

export function projectBandarAbbas(
  lat: number,
  lon: number,
  width: number,
  height: number,
  padX = 46,
  padY = 38
): { x: number; y: number } {
  const lonSpan = BANDAR_ABBAS_BOUNDS.maxLon - BANDAR_ABBAS_BOUNDS.minLon;
  const latSpan = BANDAR_ABBAS_BOUNDS.maxLat - BANDAR_ABBAS_BOUNDS.minLat;
  const usableW = Math.max(10, width - padX * 2);
  const usableH = Math.max(10, height - padY * 2);
  const nx = Math.max(0, Math.min(1, (lon - BANDAR_ABBAS_BOUNDS.minLon) / lonSpan));
  const ny = Math.max(0, Math.min(1, (lat - BANDAR_ABBAS_BOUNDS.minLat) / latSpan));
  return {
    x: padX + nx * usableW,
    y: height - padY - ny * usableH,
  };
}

export function isInsideBandarAbbas(lat: number, lon: number): boolean {
  return (
    lat >= BANDAR_ABBAS_BOUNDS.minLat - 0.04 &&
    lat <= BANDAR_ABBAS_BOUNDS.maxLat + 0.05 &&
    lon >= BANDAR_ABBAS_BOUNDS.minLon - 0.06 &&
    lon <= BANDAR_ABBAS_BOUNDS.maxLon + 0.06
  );
}

export function snapToNearestCityNode(
  lat: number,
  lon: number,
  nodes: BandarAbbasNode[] = BANDAR_ABBAS_NODES
): { node: BandarAbbasNode; distanceKm: number } {
  let best = nodes[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const node of nodes) {
    const d = haversineDistanceKm(lat, lon, node.lat, node.lon);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return { node: best, distanceKm: Number(bestDist.toFixed(2)) };
}

export function resolveTrafficSchedule(
  schedule: TrafficScheduleMode,
  hour = new Date().getHours()
): Exclude<TrafficScheduleMode, 'live'> {
  if (schedule !== 'live') return schedule;
  if (hour >= 7 && hour < 10) return 'morning';
  if ((hour >= 11 && hour < 13) || (hour >= 17 && hour < 22)) return 'evening';
  if (hour >= 22 || hour < 6) return 'night';
  return 'morning';
}

export function resolveEdgeFlow(
  edge: BandarAbbasRoadEdge,
  schedule: TrafficScheduleMode,
  hour = new Date().getHours()
): TrafficFlowLevel {
  const effective = schedule === 'live' ? resolveTrafficSchedule('live', hour) : schedule;
  if (effective === 'night') return 'smooth';
  if (effective === 'morning') return edge.peakMorning ?? edge.baseFlow;
  if (effective === 'evening') return edge.peakEvening ?? edge.baseFlow;
  return edge.baseFlow;
}

const FLOW_SEVERITY: Record<TrafficFlowLevel, number> = {
  smooth: 0,
  moderate: 1,
  heavy: 2,
  congested: 3,
};

function computeEdgeWeight(
  distanceKm: number,
  edge: BandarAbbasRoadEdge,
  flow: TrafficFlowLevel,
  mode: UrbanRouteMode
): number {
  const speedFactor = TRAFFIC_FLOW_META[flow].speedFactor;
  const effSpeed = Math.max(10, edge.speedLimitKmh * speedFactor);
  const minutes = (distanceKm / effSpeed) * 60;

  if (mode === 'shortest') return distanceKm;
  if (mode === 'avoid_traffic') {
    const penalty = flow === 'congested' ? 3.2 : flow === 'heavy' ? 2.1 : flow === 'moderate' ? 1.25 : 1;
    return minutes * penalty;
  }
  if (mode === 'avoid_alleys') {
    const alleyPenalty = edge.roadClass === 'alley' ? 3.6 : edge.roadClass === 'street' ? 1.25 : 0.9;
    return minutes * alleyPenalty;
  }
  return minutes;
}

export function computeCityRoute(
  originId: string,
  destinationId: string,
  mode: UrbanRouteMode = 'fastest',
  schedule: TrafficScheduleMode = 'live',
  hour = new Date().getHours()
): CityRoutePlan | null {
  const nodeMap = new Map(BANDAR_ABBAS_NODES.map((n) => [n.id, n]));
  const origin = nodeMap.get(originId);
  const destination = nodeMap.get(destinationId);
  if (!origin || !destination) return null;

  if (origin.id === destination.id) {
    return {
      origin,
      destination,
      mode,
      schedule,
      nodes: [origin],
      segments: [],
      totalDistanceKm: 0,
      totalDurationMin: 0,
      avgSpeedKmh: 0,
      alleySegmentsCount: 0,
      estimatedFuelLiters: 0,
      overallFlow: 'smooth',
    };
  }

  // Build undirected adjacency list
  const adj = new Map<string, Array<{ neighborId: string; edge: BandarAbbasRoadEdge }>>();
  for (const edge of BANDAR_ABBAS_ROAD_EDGES) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    if (!adj.has(edge.to)) adj.set(edge.to, []);
    adj.get(edge.from)!.push({ neighborId: edge.to, edge });
    adj.get(edge.to)!.push({ neighborId: edge.from, edge });
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: BandarAbbasRoadEdge } | null>();
  const visited = new Set<string>();

  for (const node of BANDAR_ABBAS_NODES) {
    dist.set(node.id, Number.POSITIVE_INFINITY);
    prev.set(node.id, null);
  }
  dist.set(origin.id, 0);

  while (visited.size < BANDAR_ABBAS_NODES.length) {
    let currentId: string | null = null;
    let bestVal = Number.POSITIVE_INFINITY;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < bestVal) {
        bestVal = d;
        currentId = id;
      }
    }
    if (!currentId || currentId === destination.id) break;
    visited.add(currentId);

    const neighbors = adj.get(currentId) ?? [];
    for (const { neighborId, edge } of neighbors) {
      if (visited.has(neighborId)) continue;
      const fromN = nodeMap.get(currentId);
      const toN = nodeMap.get(neighborId);
      if (!fromN || !toN) continue;
      const dKm = Math.max(0.25, haversineDistanceKm(fromN.lat, fromN.lon, toN.lat, toN.lon));
      const flow = resolveEdgeFlow(edge, schedule, hour);
      const alt = bestVal + computeEdgeWeight(dKm, edge, flow, mode);
      if (alt < (dist.get(neighborId) ?? Number.POSITIVE_INFINITY)) {
        dist.set(neighborId, alt);
        prev.set(neighborId, { nodeId: currentId, edge });
      }
    }
  }

  // Reconstruct path
  const pathNodes: BandarAbbasNode[] = [];
  const rawSteps: Array<{ from: BandarAbbasNode; to: BandarAbbasNode; edge: BandarAbbasRoadEdge }> = [];
  let cursor = destination.id;
  while (cursor !== origin.id) {
    const step = prev.get(cursor);
    if (!step) return null;
    const fromN = nodeMap.get(step.nodeId)!;
    const toN = nodeMap.get(cursor)!;
    rawSteps.unshift({ from: fromN, to: toN, edge: step.edge });
    cursor = step.nodeId;
  }
  pathNodes.push(origin, ...rawSteps.map((s) => s.to));

  const segments: CityRouteSegment[] = rawSteps.map((step, idx) => {
    const distanceKm = Math.max(
      0.25,
      Number((haversineDistanceKm(step.from.lat, step.from.lon, step.to.lat, step.to.lon) * 1.18).toFixed(2))
    );
    const flow = resolveEdgeFlow(step.edge, schedule, hour);
    const effectiveSpeedKmh = Math.max(
      12,
      Math.round(step.edge.speedLimitKmh * TRAFFIC_FLOW_META[flow].speedFactor)
    );
    const durationMin = Math.max(1, Number(((distanceKm / effectiveSpeedKmh) * 60).toFixed(1)));
    const verb = idx === 0 ? 'حرکت را از' : idx === rawSteps.length - 1 ? 'در ادامه وارد' : 'سپس وارد';
    const roadTypeLabel = ROAD_CLASS_META[step.edge.roadClass].labelFa;
    const instructionFa = `${verb} ${step.edge.nameFa} (${roadTypeLabel}) به سمت ${step.to.shortLabelFa} شوید — سقف مجاز ${toPersianDigits(step.edge.speedLimitKmh)} کم/س.`;

    return {
      edge: step.edge,
      fromNode: step.from,
      toNode: step.to,
      distanceKm,
      durationMin,
      flow,
      effectiveSpeedKmh,
      instructionFa,
    };
  });

  const totalDistanceKm = Number(segments.reduce((s, x) => s + x.distanceKm, 0).toFixed(2));
  const totalDurationMin = Math.max(1, Math.round(segments.reduce((s, x) => s + x.durationMin, 0)));
  const avgSpeedKmh = totalDurationMin > 0 ? Math.round((totalDistanceKm / totalDurationMin) * 60) : 0;
  const alleySegmentsCount = segments.filter((s) => s.edge.roadClass === 'alley').length;
  // Slightly higher fuel burn in heavier traffic (urban avg ~0.082–0.115 L/km)
  const worstSeverity = segments.reduce((acc, s) => Math.max(acc, FLOW_SEVERITY[s.flow]), 0);
  const overallFlow: TrafficFlowLevel =
    worstSeverity >= 3
      ? 'congested'
      : worstSeverity === 2
        ? 'heavy'
        : worstSeverity === 1
          ? 'moderate'
          : 'smooth';
  const litersPerKm = 0.082 + worstSeverity * 0.011;
  const estimatedFuelLiters = Number((totalDistanceKm * litersPerKm).toFixed(2));

  return {
    origin,
    destination,
    mode,
    schedule,
    nodes: pathNodes,
    segments,
    totalDistanceKm,
    totalDurationMin,
    avgSpeedKmh,
    alleySegmentsCount,
    estimatedFuelLiters,
    overallFlow,
  };
}

export function evaluateCruiseControl(params: {
  currentSpeedKmh: number;
  cruiseEnabled: boolean;
  cruiseTargetKmh: number;
  roadLimitKmh: number;
  roadClass: BandarAbbasRoadEdge['roadClass'];
  roadNameFa: string;
}): CruiseControlEvaluation {
  const speed = Math.max(0, Math.round(params.currentSpeedKmh));
  const target = Math.max(20, Math.round(params.cruiseTargetKmh));
  const limit = Math.max(20, Math.round(params.roadLimitKmh));
  const excessLimitKmh = Math.max(0, speed - limit);
  const excessCruiseKmh = params.cruiseEnabled ? Math.max(0, speed - target) : 0;

  const recommendedGearFa =
    speed === 0
      ? 'خلاص / ایست'
      : speed <= 25
        ? 'دنده ۱ تا ۲'
        : speed <= 42
          ? 'دنده ۲ تا ۳'
          : speed <= 62
            ? 'دنده ۳ تا ۴'
            : 'دنده ۴ تا ۵';

  const alleyWarningFa =
    params.roadClass === 'alley'
      ? `در ${params.roadNameFa} (کوچه/بافت داخلی) تردد عابر پیاده و پیچ دید‌محدود محتمل است؛ سرعت مطمئنه زیر ۳۰ کم/س توصیه می‌شود.`
      : null;

  if (speed > limit) {
    return {
      status: 'over_limit',
      labelFa: `تجاوز از سقف مجاز (${toPersianDigits(excessLimitKmh)}+ کم/س)`,
      spokenText: `هشدار کروز سرعت. سرعت شما ${speed} کیلومتر بر ساعت و بیش از حد مجاز ${limit} در ${params.roadNameFa} است. سرعت را کاهش دهید.`,
      excessLimitKmh,
      excessCruiseKmh,
      recommendedGearFa,
      alleyWarningFa,
      isUrgent: true,
    };
  }

  if (!params.cruiseEnabled) {
    return {
      status: 'off',
      labelFa: 'کروز سرعت غیرفعال',
      spokenText: null,
      excessLimitKmh: 0,
      excessCruiseKmh: 0,
      recommendedGearFa,
      alleyWarningFa,
      isUrgent: false,
    };
  }

  if (speed > target + 3) {
    return {
      status: 'over_cruise',
      labelFa: `بالاتر از کروز تنظیم‌شده (${toPersianDigits(target)} کم/س)`,
      spokenText: `توجه. سرعت خودرو از کروز تنظیم‌شده ${target} کیلومتر بر ساعت بالاتر رفته است.`,
      excessLimitKmh: 0,
      excessCruiseKmh,
      recommendedGearFa,
      alleyWarningFa,
      isUrgent: false,
    };
  }

  if (Math.abs(speed - target) <= 3 && speed > 0) {
    return {
      status: 'on_target',
      labelFa: `ثابت روی سرعت کروز (${toPersianDigits(target)} کم/س)`,
      spokenText: null,
      excessLimitKmh: 0,
      excessCruiseKmh: 0,
      recommendedGearFa,
      alleyWarningFa,
      isUrgent: false,
    };
  }

  return {
    status: 'below',
    labelFa: `زیر سرعت کروز هدف (${toPersianDigits(target)} کم/س)`,
    spokenText: null,
    excessLimitKmh: 0,
    excessCruiseKmh: 0,
    recommendedGearFa,
    alleyWarningFa,
    isUrgent: false,
  };
}
