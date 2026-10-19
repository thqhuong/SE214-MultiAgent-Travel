import requestRoundTrip from './request_round_trip.json';
import requestOneWay from './request_one_way.json';
import responseCompleteFeasible from './response_complete_feasible.json';
import responsePartialUnverified from './response_partial_unverified.json';
import responseInfeasibleBudget from './response_infeasible_budget.json';
import responseNoData from './response_no_data.json';
import error422InvalidInput from './error_422_invalid_input.json';
import error422LocationAmbiguous from './error_422_location_ambiguous.json';
import error429RateLimit from './error_429_rate_limit.json';
import error503Quota from './error_503_quota.json';
import error504Timeout from './error_504_timeout.json';
import { PlanRequest, PlanResponse, ErrorEnvelope } from '../types/plan';

export const mockFixtures = {
  requests: {
    roundTrip: requestRoundTrip as PlanRequest,
    oneWay: requestOneWay as PlanRequest,
  },
  responses: {
    completeFeasible: responseCompleteFeasible as unknown as PlanResponse,
    partialUnverified: responsePartialUnverified as unknown as PlanResponse,
    infeasibleBudget: responseInfeasibleBudget as unknown as PlanResponse,
    noData: responseNoData as unknown as PlanResponse,
  },
  errors: {
    invalidInput: error422InvalidInput as ErrorEnvelope,
    locationAmbiguous: error422LocationAmbiguous as ErrorEnvelope,
    rateLimit: error429RateLimit as ErrorEnvelope,
    quotaExhausted: error503Quota as ErrorEnvelope,
    timeout: error504Timeout as ErrorEnvelope,
  },
};
