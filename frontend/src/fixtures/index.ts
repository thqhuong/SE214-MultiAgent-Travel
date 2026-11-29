import requestRoundTrip from './request_round_trip.json';
import requestOneWay from './request_one_way.json';
import requestOneWayCustomPrices from './request_one_way_custom_prices.json';
import request2d2p3m from './request_2d2p_3m.json';
import responseCompleteFeasible from './response_complete_feasible.json';
import responseCompleteFeasible2d2p from './response_complete_feasible_2d2p.json';
import responsePartialUnverified from './response_partial_unverified.json';
import responseInfeasibleBudget from './response_infeasible_budget.json';
import responseInfeasibleTime from './response_infeasible_time.json';
import responseNoData from './response_no_data.json';
import error422InvalidInput from './error_422_invalid_input.json';
import error422LocationAmbiguous from './error_422_location_ambiguous.json';
import error429RateLimit from './error_429_rate_limit.json';
import error503Quota from './error_503_quota.json';
import error503ProviderUnavailable from './error_503_provider_unavailable.json';
import error503ResourceBudget from './error_503_resource_budget.json';
import error504Timeout from './error_504_timeout.json';
import error500Internal from './error_500_internal.json';
import { PlanRequest, PlanResponse, ErrorEnvelope } from '../types/plan';

export const mockFixtures = {
  requests: {
    roundTrip: requestRoundTrip as PlanRequest,
    roundTrip2d2p: request2d2p3m as PlanRequest,
    oneWay: requestOneWay as PlanRequest,
    oneWayCustomPrices: requestOneWayCustomPrices as PlanRequest,
  },
  responses: {
    completeFeasible: responseCompleteFeasible as unknown as PlanResponse,
    completeFeasible2d2p: responseCompleteFeasible2d2p as unknown as PlanResponse,
    partialUnverified: responsePartialUnverified as unknown as PlanResponse,
    infeasibleBudget: responseInfeasibleBudget as unknown as PlanResponse,
    infeasibleTime: responseInfeasibleTime as unknown as PlanResponse,
    noData: responseNoData as unknown as PlanResponse,
  },
  errors: {
    invalidInput: error422InvalidInput as ErrorEnvelope,
    locationAmbiguous: error422LocationAmbiguous as ErrorEnvelope,
    rateLimit: error429RateLimit as ErrorEnvelope,
    quotaExhausted: error503Quota as ErrorEnvelope,
    providerUnavailable: error503ProviderUnavailable as ErrorEnvelope,
    resourceBudgetExhausted: error503ResourceBudget as ErrorEnvelope,
    timeout: error504Timeout as ErrorEnvelope,
    internal: error500Internal as ErrorEnvelope,
  },
};
