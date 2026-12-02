import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as dashboardService from './dashboard.service';
import type { PatientsPerDoctorQuery, TrendsQuery } from './dashboard.validator';

const DASHBOARD_CACHE_CONTROL = 'private, max-age=30';

export const getSummary = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getSummary();
  res.set('Cache-Control', DASHBOARD_CACHE_CONTROL);
  sendSuccess(res, data);
});

export const getPatientsPerDoctor = asyncHandler(async (req, res) => {
  const { limit } = req.query as unknown as PatientsPerDoctorQuery;
  const data = await dashboardService.getPatientsPerDoctor(limit);
  res.set('Cache-Control', DASHBOARD_CACHE_CONTROL);
  sendSuccess(res, data);
});

export const getTrends = asyncHandler(async (req, res) => {
  const query = req.query as unknown as TrendsQuery;
  const data = await dashboardService.getTrends(query);
  res.set('Cache-Control', DASHBOARD_CACHE_CONTROL);
  sendSuccess(res, data);
});

export const getConditions = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getConditionsDistribution();
  res.set('Cache-Control', DASHBOARD_CACHE_CONTROL);
  sendSuccess(res, data);
});

export const getSpecializations = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getSpecializationsBreakdown();
  res.set('Cache-Control', DASHBOARD_CACHE_CONTROL);
  sendSuccess(res, data);
});
