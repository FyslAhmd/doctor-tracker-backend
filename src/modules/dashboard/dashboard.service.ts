import { DASHBOARD_CACHE_PREFIX, DASHBOARD_CACHE_TTL_MS, dashboardCache } from '../../utils/cache';
import { Doctor } from '../doctor/doctor.model';
import { Patient, type PatientCondition } from '../patient/patient.model';
import type { TrendInterval, TrendRange, TrendsQuery } from './dashboard.validator';

export interface DashboardSummary {
  totalDoctors: number;
  totalPatients: number;
  avgPatientsPerDoctor: number;
  newPatientsLast30Days: number;
  newDoctorsLast30Days: number;
  doctorsGrowthPercent: number;
  patientsGrowthPercent: number;
  previousPeriod: {
    doctors: number;
    patients: number;
  };
}

export interface PatientsPerDoctorItem {
  doctorId: string;
  name: string;
  specialization: string;
  hospital: string;
  patientCount: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  patients: number;
  doctors: number;
}

export interface TrendsResult {
  range: TrendRange;
  interval: TrendInterval;
  series: TrendPoint[];
}

export interface ConditionBreakdownItem {
  condition: PatientCondition;
  count: number;
  percentage: number;
}

export interface ConditionsResult {
  total: number;
  items: ConditionBreakdownItem[];
}

export interface SpecializationBreakdownItem {
  specialization: string;
  doctorCount: number;
  patientCount: number;
}

interface CountFacetResult {
  total: { count: number }[];
  last30Days: { count: number }[];
  prev30Days: { count: number }[];
}

interface BucketCount {
  _id: string;
  count: number;
}

interface RawConditionBucket {
  _id: PatientCondition;
  count: number;
}

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function calculateGrowthPercent(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function formatUtcDayKey(date: Date): string {
  return `${date.getUTCFullYear()}-${padTwo(date.getUTCMonth() + 1)}-${padTwo(date.getUTCDate())}`;
}

function formatUtcMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${padTwo(date.getUTCMonth() + 1)}`;
}

function formatDayLabel(date: Date): string {
  const month = MONTH_SHORT_NAMES[date.getUTCMonth()] ?? 'Jan';
  return `${month} ${date.getUTCDate()}`;
}

function formatMonthLabel(date: Date): string {
  const month = MONTH_SHORT_NAMES[date.getUTCMonth()] ?? 'Jan';
  const shortYear = String(date.getUTCFullYear()).slice(-2);
  return `${month} '${shortYear}`;
}

function getTrendWindow(range: TrendRange): { startDate: Date; endDate: Date } {
  const now = new Date();
  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
  );

  let startDate: Date;
  if (range === '7d') {
    startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6, 0, 0, 0, 0)
    );
  } else if (range === '30d') {
    startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29, 0, 0, 0, 0)
    );
  } else {
    // 12m: first day of the month, 11 months ago -> 12 full calendar months including current month
    startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1, 0, 0, 0, 0));
  }

  return { startDate, endDate };
}

function generateTimeBuckets(
  startDate: Date,
  endDate: Date,
  interval: TrendInterval
): { key: string; label: string }[] {
  const buckets: { key: string; label: string }[] = [];

  if (interval === 'month') {
    const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
    const endMonth = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));

    while (cursor <= endMonth) {
      buckets.push({
        key: formatUtcMonthKey(cursor),
        label: formatMonthLabel(cursor),
      });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
  } else {
    const cursor = new Date(
      Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate())
    );
    const endDay = new Date(
      Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate())
    );

    while (cursor <= endDay) {
      buckets.push({
        key: formatUtcDayKey(cursor),
        label: formatDayLabel(cursor),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  return buckets;
}

export async function getSummary(): Promise<DashboardSummary> {
  const cacheKey = `${DASHBOARD_CACHE_PREFIX}summary`;
  const cached = dashboardCache.get<DashboardSummary>(cacheKey);
  if (cached) {
    return cached;
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const facetPipeline = [
    {
      $facet: {
        total: [{ $count: 'count' }],
        last30Days: [{ $match: { createdAt: { $gte: thirtyDaysAgo } } }, { $count: 'count' }],
        prev30Days: [
          { $match: { createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } } },
          { $count: 'count' },
        ],
      },
    },
  ];

  const [doctorFacets, patientFacets] = await Promise.all([
    Doctor.aggregate<CountFacetResult>(facetPipeline),
    Patient.aggregate<CountFacetResult>(facetPipeline),
  ]);

  const docStats = doctorFacets[0];
  const patStats = patientFacets[0];

  const totalDoctors = docStats?.total[0]?.count ?? 0;
  const newDoctorsLast30Days = docStats?.last30Days[0]?.count ?? 0;
  const prevDoctors30Days = docStats?.prev30Days[0]?.count ?? 0;

  const totalPatients = patStats?.total[0]?.count ?? 0;
  const newPatientsLast30Days = patStats?.last30Days[0]?.count ?? 0;
  const prevPatients30Days = patStats?.prev30Days[0]?.count ?? 0;

  const summary: DashboardSummary = {
    totalDoctors,
    totalPatients,
    avgPatientsPerDoctor: totalDoctors > 0 ? Number((totalPatients / totalDoctors).toFixed(1)) : 0,
    newPatientsLast30Days,
    newDoctorsLast30Days,
    doctorsGrowthPercent: calculateGrowthPercent(newDoctorsLast30Days, prevDoctors30Days),
    patientsGrowthPercent: calculateGrowthPercent(newPatientsLast30Days, prevPatients30Days),
    previousPeriod: {
      doctors: prevDoctors30Days,
      patients: prevPatients30Days,
    },
  };

  dashboardCache.set(cacheKey, summary, DASHBOARD_CACHE_TTL_MS);
  return summary;
}

export async function getPatientsPerDoctor(limit: number): Promise<PatientsPerDoctorItem[]> {
  const cacheKey = `${DASHBOARD_CACHE_PREFIX}patients-per-doctor:${limit}`;
  const cached = dashboardCache.get<PatientsPerDoctorItem[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const items = await Doctor.aggregate<PatientsPerDoctorItem>([
    { $sort: { patientCount: -1, createdAt: -1 } },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        doctorId: { $toString: '$_id' },
        name: 1,
        specialization: 1,
        hospital: 1,
        patientCount: 1,
      },
    },
  ]);

  dashboardCache.set(cacheKey, items, DASHBOARD_CACHE_TTL_MS);
  return items;
}

export async function getTrends(query: TrendsQuery): Promise<TrendsResult> {
  const { range, interval } = query;
  const cacheKey = `${DASHBOARD_CACHE_PREFIX}trends:${range}:${interval}`;
  const cached = dashboardCache.get<TrendsResult>(cacheKey);
  if (cached) {
    return cached;
  }

  const { startDate, endDate } = getTrendWindow(range);
  const dateFormat = interval === 'month' ? '%Y-%m' : '%Y-%m-%d';

  const buildTrendPipeline = () => [
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: dateFormat,
            date: '$createdAt',
            timezone: 'UTC',
          },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 as const } },
  ];

  const [patientBuckets, doctorBuckets] = await Promise.all([
    Patient.aggregate<BucketCount>(buildTrendPipeline()),
    Doctor.aggregate<BucketCount>(buildTrendPipeline()),
  ]);

  const patientMap = new Map(patientBuckets.map((b) => [b._id, b.count]));
  const doctorMap = new Map(doctorBuckets.map((b) => [b._id, b.count]));

  const buckets = generateTimeBuckets(startDate, endDate, interval);
  const series: TrendPoint[] = buckets.map((bucket) => ({
    date: bucket.key,
    label: bucket.label,
    patients: patientMap.get(bucket.key) ?? 0,
    doctors: doctorMap.get(bucket.key) ?? 0,
  }));

  const result: TrendsResult = {
    range,
    interval,
    series,
  };

  dashboardCache.set(cacheKey, result, DASHBOARD_CACHE_TTL_MS);
  return result;
}

export async function getConditionsDistribution(): Promise<ConditionsResult> {
  const cacheKey = `${DASHBOARD_CACHE_PREFIX}conditions`;
  const cached = dashboardCache.get<ConditionsResult>(cacheKey);
  if (cached) {
    return cached;
  }

  const rawBuckets = await Patient.aggregate<RawConditionBucket>([
    {
      $group: {
        _id: '$condition',
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1, _id: 1 } },
  ]);

  const total = rawBuckets.reduce((sum, item) => sum + item.count, 0);
  const items: ConditionBreakdownItem[] = rawBuckets.map((bucket) => ({
    condition: bucket._id,
    count: bucket.count,
    percentage: total > 0 ? Number(((bucket.count / total) * 100).toFixed(1)) : 0,
  }));

  const result: ConditionsResult = { total, items };
  dashboardCache.set(cacheKey, result, DASHBOARD_CACHE_TTL_MS);
  return result;
}

export async function getSpecializationsBreakdown(): Promise<SpecializationBreakdownItem[]> {
  const cacheKey = `${DASHBOARD_CACHE_PREFIX}specializations`;
  const cached = dashboardCache.get<SpecializationBreakdownItem[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const items = await Doctor.aggregate<SpecializationBreakdownItem>([
    {
      $group: {
        _id: '$specialization',
        doctorCount: { $sum: 1 },
        patientCount: { $sum: '$patientCount' },
      },
    },
    { $sort: { doctorCount: -1, patientCount: -1, _id: 1 } },
    {
      $project: {
        _id: 0,
        specialization: '$_id',
        doctorCount: 1,
        patientCount: 1,
      },
    },
  ]);

  dashboardCache.set(cacheKey, items, DASHBOARD_CACHE_TTL_MS);
  return items;
}
