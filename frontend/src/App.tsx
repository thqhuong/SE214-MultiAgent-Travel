import React, { useState, useRef, useEffect } from 'react';
import { PlanRequest, PlanResponse, ErrorEnvelope, AmbiguitySuggestion } from './types/plan';
import { mockFixtures } from './fixtures';
import { planService, MockScenario, AgentProgressEvent } from './services/planService';
import { Navbar, BackendStatus } from './components/Navbar';
import { TripInputForm } from './components/TripInputForm';
import { PlanningLoadingView } from './components/PlanningLoadingView';
import { PlanResultView } from './components/PlanResultView';
import { ErrorAlertView } from './components/ErrorAlertView';
import { DisambiguationModal } from './components/DisambiguationModal';
import { ReplanControlBar } from './components/ReplanControlBar';
import { EditCriteriaDrawer } from './components/EditCriteriaDrawer';

import { LandingPage } from './components/LandingPage';
import './styles/travel.css';
import './styles/planner.css';
import './styles/itinerary.css';

const route = () => new URLSearchParams(location.search).get('view') === 'planner' ? 'FORM' : 'LANDING';
const devTools = new URLSearchParams(location.search).get('devtools') === '1';

type ViewMode = 'LANDING' | 'FORM' | 'LOADING' | 'RESULT';

export const App: React.FC = () => {
  // Data source mode: 'backend' (/api/v2 live/fixture backend) or 'mock' (pure frontend fixtures)
  const [dataSourceMode, setDataSourceMode] = useState<'backend' | 'mock'>(() =>
    devTools && planService.isUsingMock() ? 'mock' : 'backend'
  );

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    isChecking: false,
    state: 'offline',
    message: 'Chưa kiểm tra',
  });

  const [currentScenario, setCurrentScenario] = useState<MockScenario>('complete_feasible');
  const [viewMode, setViewMode] = useState<ViewMode>(route);
  const [currentRequest, setCurrentRequest] = useState<PlanRequest>(mockFixtures.requests.roundTrip);
  const [formVersion, setFormVersion] = useState(0);
  const [editNotice, setEditNotice] = useState('');
  const [editedDay, setEditedDay] = useState<number>();
  const [currentPlan, setCurrentPlan] = useState<PlanResponse | null>(null);
  const [agentEvents, setAgentEvents] = useState<AgentProgressEvent[]>([]);

  // Recalculation & In-Context Error states (Banner on Result View)
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [replanErrorEnvelope, setReplanErrorEnvelope] = useState<ErrorEnvelope | null>(null);

  // Initial Submit Error states (Banner on Form View - Never lost user input!)
  const [serverBannerError, setServerBannerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Record<string, string> | undefined>(undefined);
  const [retryUntil, setRetryUntil] = useState(0);
  const [retrySeconds, setRetrySeconds] = useState(0);

  useEffect(() => {
    if (!retryUntil) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((retryUntil - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (remaining === 0) setRetryUntil(0);
    }, 250);
    return () => window.clearInterval(timer);
  }, [retryUntil]);

  // Edit Drawer state
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);

  // Cancellation controller ref
  const abortControllerRef = useRef<AbortController | null>(null);
  const healthCheckControllerRef = useRef<AbortController | null>(null);
  const retryRequestRef = useRef<PlanRequest | null>(null);
  // Request sequence counter to prevent race conditions from delayed responses
  const requestSeqRef = useRef<number>(0);

  const generateWithProgress = (
    request: PlanRequest, scenario: MockScenario, signal: AbortSignal, seq: number,
  ) => {
    setAgentEvents([]);
    const isCurrent = () => seq === requestSeqRef.current && !signal.aborted;
    return planService.generatePlan(request, scenario, signal, {
      onEvent: event => {
        if (!isCurrent()) return;
        setAgentEvents(events => isCurrent() ? [
          ...events.filter(previous => previous.stage !== event.stage ||
            (previous.status !== 'running' && previous.step_id !== event.step_id)),
          event,
        ].slice(-8) : events);
      },
      onFallback: () => {
        if (isCurrent()) setAgentEvents(events => isCurrent() ? [] : events);
      },
    });
  };

  // Disambiguation modal state
  const [disambiguation, setDisambiguation] = useState<{
    query: string;
    field: 'origin' | 'destination';
    suggestions: AmbiguitySuggestion[];
    request: PlanRequest;
    isReplan: boolean;
  } | null>(null);

  const showDisambiguation = (envelope: ErrorEnvelope | undefined, request: PlanRequest, isReplan: boolean) => {
    const error = envelope?.error;
    const details = error?.details;
    if (
      error?.code !== 'LOCATION_AMBIGUOUS' ||
      (details?.field !== 'origin' && details?.field !== 'destination') ||
      !details.suggestions?.length
    ) {
      return false;
    }
    setDisambiguation({
      field: details.field,
      query: details.ambiguous_query ?? request[details.field].query,
      suggestions: details.suggestions,
      request,
      isReplan,
    });
    return true;
  };

  /**
   * Helper to normalize field errors from backend contracts_v2 (field_errors list or single field)
   */
  const extractFieldErrors = (details: any, fallbackMsg: string): Record<string, string> => {
    const errorMap: Record<string, string> = {};
    if (!details) return errorMap;

    if (Array.isArray(details.field_errors)) {
      for (const item of details.field_errors) {
        if (item && item.field) {
          errorMap[item.field] = item.message || fallbackMsg;
          const baseField = item.field.split('.')[0];
          if (baseField && !errorMap[baseField]) {
            errorMap[baseField] = item.message || fallbackMsg;
          }
        }
      }
    } else if (typeof details.field === 'string') {
      errorMap[details.field] = details.message || fallbackMsg;
      const baseField = details.field.split('.')[0];
      if (baseField && !errorMap[baseField]) {
        errorMap[baseField] = details.message || fallbackMsg;
      }
    }
    return errorMap;
  };

  /**
   * Health check / ping to backend
   */
  const checkBackendStatus = async () => {
    healthCheckControllerRef.current?.abort();
    const controller = new AbortController();
    healthCheckControllerRef.current = controller;
    setBackendStatus((prev) => ({ ...prev, isChecking: true }));
    const result = await planService.checkBackendHealth(controller.signal);
    if (controller.signal.aborted) return;
    setBackendStatus({ ...result, isChecking: false });
  };

  useEffect(() => {
    if (dataSourceMode === 'backend' && viewMode !== 'LANDING') {
      planService.setUseMock(false);
      const check = window.setTimeout(checkBackendStatus, 0);
      return () => {
        clearTimeout(check);
        healthCheckControllerRef.current?.abort();
      };
    }
  }, [dataSourceMode, viewMode === 'LANDING']);

  const handleDataSourceModeChange = (mode: 'backend' | 'mock') => {
    healthCheckControllerRef.current?.abort();
    setBackendStatus((prev) => ({ ...prev, isChecking: false }));
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecalculating(false);
    if (viewMode === 'LOADING') setViewMode(currentPlan ? 'RESULT' : 'FORM');
    setDataSourceMode(mode);
    planService.setUseMock(mode === 'mock');
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setDisambiguation(null);
    retryRequestRef.current = null;
  };

  /**
   * Switch scenarios from the Navbar dropdown
   */
  const handleScenarioChange = async (scenario: MockScenario) => {
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecalculating(false);
    if (viewMode === 'LOADING') setViewMode(currentPlan ? 'RESULT' : 'FORM');
    setCurrentScenario(scenario);
    planService.setMockScenario(scenario);
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setDisambiguation(null);
    retryRequestRef.current = null;

    // If ambiguous scenario chosen, immediately demonstrate the disambiguation modal
    if (scenario === 'error_422_ambiguous') {
      showDisambiguation(mockFixtures.errors.locationAmbiguous, currentRequest, viewMode === 'RESULT');
      return;
    }

    const reqToUse = scenario === 'complete_feasible_2d2p' ? mockFixtures.requests.roundTrip2d2p : currentRequest;


    // Cancel any previous in-flight request
    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Simulate recalculation if already viewing a result, or loading if in form view
    if (viewMode === 'RESULT' && currentPlan) {
      setIsRecalculating(true);
      try {
        const res = await generateWithProgress(reqToUse, scenario, controller.signal, seq);
        if (seq !== requestSeqRef.current) return;
        setCurrentRequest(reqToUse);
        setCurrentPlan(res);
        setIsRecalculating(false);
      } catch (err: any) {
        if (seq !== requestSeqRef.current) return;
        setIsRecalculating(false);
        if (err.name === 'AbortError') return;

        if (err.data && err.data.error) {
          setReplanErrorEnvelope(err.data as ErrorEnvelope);
        } else {
          setReplanErrorEnvelope({
            request_id: `err-${Date.now()}`,
            error: {
              code: 'INTERNAL_ERROR',
              message: 'Lỗi kết nối máy chủ.',
              retryable: true,
              details: null,
            },
          });
        }
      }
    } else {
      setViewMode('LOADING');
      try {
        const res = await generateWithProgress(reqToUse, scenario, controller.signal, seq);
        if (seq !== requestSeqRef.current) return;
        setCurrentRequest(reqToUse);
        setCurrentPlan(res);
        setViewMode('RESULT');
      } catch (err: any) {
        if (seq !== requestSeqRef.current) return;
        if (err.name === 'AbortError') return;

        if (err.status === 422 && showDisambiguation(err.data, reqToUse, false)) {
          setViewMode('FORM');
          return;
        }

        setServerBannerError(err.data?.error?.message || 'Có lỗi xảy ra khi gọi dịch vụ.');
        setViewMode('FORM');
      }
    }
  };

  const normalizeRequestPreferences = (req: PlanRequest): PlanRequest => {
    const trimmedNote = req.preference_note?.trim();
    const next: PlanRequest = { ...req };
    if (!trimmedNote) {
      delete next.preference_note;
      delete next.interpret_with_gemini;
      return next;
    }
    next.preference_note = trimmedNote;
    next.interpret_with_gemini = req.interpret_with_gemini === true;
    return next;
  };

  /**
   * Handle initial form submission (from Page Form)
   */
  const handleFormSubmit = async (req: PlanRequest, scenario = currentScenario) => {
    if (dataSourceMode === 'backend' && Date.now() < retryUntil) return;
    const normalizedReq = normalizeRequestPreferences(req);
    setCurrentRequest(normalizedReq);
    setDisambiguation(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setEditedDay(undefined);
    setEditNotice('');
    setReplanErrorEnvelope(null);
    retryRequestRef.current = null;

    const seq = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setViewMode('LOADING');

    try {
      const res = await generateWithProgress(normalizedReq, scenario, controller.signal, seq);
      if (seq !== requestSeqRef.current) return;
      setCurrentPlan(res);
      setViewMode('RESULT');
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      if (err.name === 'AbortError') {
        setViewMode('FORM');
        return;
      }

      if (err.status === 422 && showDisambiguation(err.data, req, false)) {
        setViewMode('FORM');
        return;
      }

      // Per Thu An spec: Form submissions preserve ALL entered data, showing banner atop form!
      let errorMsg = err.data?.error?.message;
      if (!errorMsg) {
        if (err.status === 0 || !navigator.onLine) {
          errorMsg = 'Chưa kết nối được máy chủ. Kiểm tra mạng rồi gửi lại yêu cầu.';
        } else {
          errorMsg = `Lỗi máy chủ (${err.status || 500}): Đã xảy ra sự cố khi gọi API tạo lịch trình.`;
        }
      }
      setServerBannerError(err.status ? errorMsg + ' (' + err.status + ')' : errorMsg);
      if (err.status === 429 && err.data?.error?.code === 'REQUEST_LIMIT_REACHED') {
        const seconds = err.retryAfterSeconds ?? 30;
        setRetrySeconds(seconds);
        setRetryUntil(Date.now() + seconds * 1000);
      }

      // Extract field errors if provided (supports field_errors array and single field)
      const fieldMap = extractFieldErrors(err.data?.error?.details, errorMsg);
      if (Object.keys(fieldMap).length > 0) {
        setServerFieldErrors(fieldMap);
      }

      setViewMode('FORM');
    }
  };

  /**
   * Handle recalculation (Replan) with 100% retention of previous plan on failure
   */
  const handleReplan = async (updatedRequest: PlanRequest, scenario = currentScenario) => {
    if (dataSourceMode === 'backend' && Date.now() < retryUntil) return;
    const normalizedReq = normalizeRequestPreferences(updatedRequest);
    setIsEditDrawerOpen(false);
    setDisambiguation(null);
    setIsRecalculating(true);
    setReplanErrorEnvelope(null);
    setEditNotice('');
    window.scrollTo(0, 0);
    retryRequestRef.current = normalizedReq;

    const seq = ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await generateWithProgress(normalizedReq, scenario, controller.signal, seq);
      if (seq !== requestSeqRef.current) return;
      const { extra_activity: extra, ...criteria } = normalizedReq;
      if (extra) {
        const before = extra.baseline[extra.day - 1];
        const after = res.days.find(d => d.day_number === extra.day)?.stops ?? [];
        const added = after.some(stop => stop.poi_id && stop.purpose === extra.kind
          && !before.some(item => item.poi_id === stop.poi_id));
        const retained = extra.baseline.every((day, i) =>
          day.every(visit => res.days[i]?.stops.some(stop => stop.poi_id === visit.poi_id)));
        if (!added || !retained || res.status !== 'complete' || res.feasibility !== 'feasible') {
          setIsRecalculating(false);
          retryRequestRef.current = null;
          setEditNotice("Chưa thể thêm hoạt động phù hợp. Lịch trình trước đó vẫn được giữ nguyên.");
          return;
        }
      }
      setEditedDay(extra?.day);
      if (extra) setEditNotice(`Đã thêm hoạt động vào ngày ${extra.day} và tính lại chi phí cả nhóm.`);
      setCurrentPlan(res);
      setCurrentRequest(normalizeRequestPreferences(criteria));
      retryRequestRef.current = null;
      setIsRecalculating(false);
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      setIsRecalculating(false);
      if (err.name === 'AbortError') return;

      if (err.status === 422 && showDisambiguation(err.data, updatedRequest, true)) return;
      if (dataSourceMode === 'backend' && err.status === 429) {
        const seconds = err.retryAfterSeconds ?? 30;
        setRetrySeconds(seconds);
        setRetryUntil(Date.now() + seconds * 1000);
      }

      // Per Thu An UX invariant: Retain 100% of previous result, display banner with Retry & Dismiss!
      if (err.data && err.data.error) {
        setReplanErrorEnvelope(err.data as ErrorEnvelope);
      } else {
        const isOffline = err.status === 0 || !navigator.onLine;
        setReplanErrorEnvelope({
          request_id: `err-${Date.now()}`,
          error: {
            code: isOffline ? 'PROVIDER_UNAVAILABLE' : 'PROVIDER_TIMEOUT',
            message: isOffline
              ? 'Mất kết nối tới backend (/api/v2). Kết quả trước đó vẫn được giữ nguyên để bạn tham khảo.'
              : (err.message || 'Tính toán lại không thành công. Kết quả trước đó vẫn được giữ nguyên.'),
            retryable: true,
            details: null,
          },
        });
      }
    }
  };

  /**
   * Cancel in-flight request
   */
  const handleCancelLoading = () => {
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    retryRequestRef.current = null;
    setIsRecalculating(false);
    if (currentPlan) {
      setViewMode('RESULT');
    } else {
      setViewMode('FORM');
    }
  };

  /**
   * Disambiguation candidate selected
   */
  const handleSuggestionSelect = (suggestion: AmbiguitySuggestion) => {
    if (!disambiguation) return;

    const updatedRequest: PlanRequest = {
      ...disambiguation.request,
      [disambiguation.field]: {
        query: suggestion.query,
        province: suggestion.province,
      },
    };

    const scenario = 'complete_feasible';
    if (dataSourceMode === 'mock') {
      setCurrentScenario(scenario);
      planService.setMockScenario(scenario);
    }
    if (disambiguation.isReplan) {
      handleReplan(updatedRequest, scenario);
    } else {
      handleFormSubmit(updatedRequest, scenario);
    }
  };

  const navigate = (next: 'LANDING' | 'FORM', preset?: PlanRequest, push = true) => {
    if (push && next !== route()) {
      const url = new URL(location.href);
      url.hash = '';
      if (next === 'FORM') url.searchParams.set('view', 'planner');
      else url.searchParams.delete('view');
      history.pushState(null, '', url);
    }
    setCurrentPlan(null);
    setIsEditDrawerOpen(false);
    if (next === 'FORM') {
      setCurrentRequest(preset ?? mockFixtures.requests.roundTrip);
      setFormVersion(version => version + 1);
    }
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    retryRequestRef.current = null;
    setDisambiguation(null);
    setIsRecalculating(false);
    setViewMode(next);
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const back = () => {
      if ((route() === 'LANDING') !== (viewMode === 'LANDING')) navigate(route(), undefined, false);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [viewMode]);

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }, [viewMode]);

  const handleExport = () => {
    if (!currentPlan) return;
    const blob = new Blob([JSON.stringify(currentPlan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `itinerary_${currentPlan.request_id || 'travel'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      <Navbar
        dataSourceMode={dataSourceMode}
        onDataSourceModeChange={handleDataSourceModeChange}
        backendStatus={backendStatus}
        onRefreshBackendStatus={checkBackendStatus}
        currentScenario={currentScenario}
        onScenarioChange={handleScenarioChange}
        home={viewMode === 'LANDING'}
        devTools={devTools}
        onHome={() => navigate('LANDING')}
        onReset={() => navigate('FORM')}
      />

      <main tabIndex={-1} id="content" className={viewMode === 'LANDING' ? 'home' : 'main-content'}>
        {viewMode === 'LANDING' && (
          <LandingPage onStart={(preset) => navigate('FORM', preset)} />
        )}
        {/* VIEW MODE 1: FORM */}
        {viewMode === 'FORM' && (
          <TripInputForm
            key={formVersion}
            initialValues={currentRequest}
            onSubmit={handleFormSubmit}
            isLoading={false}
            serverBannerError={serverBannerError}
            retryAfterSeconds={dataSourceMode === 'backend' ? retrySeconds : 0}
            serverFieldErrors={serverFieldErrors}
            showLivePriceHint={dataSourceMode === 'backend' && backendStatus.dataMode === 'live'}
          />
        )}

        {/* VIEW MODE 2: LOADING */}
        {viewMode === 'LOADING' && (
          <PlanningLoadingView
            agentEvents={agentEvents}
            origin={currentRequest.origin.query}
            destination={currentRequest.destination.query}
            days={currentRequest.days}
            dataSourceMode={dataSourceMode}
            analyzingPreferences={
              dataSourceMode === 'backend'
              && planService.supportsGeminiPreferences
              && Boolean(currentRequest.preference_note?.trim())
              && currentRequest.interpret_with_gemini === true
            }
            onCancel={handleCancelLoading}
          />
        )}

        {/* VIEW MODE 3: RESULT */}
        {viewMode === 'RESULT' && currentPlan && (
          <>
            {/* If recalculation error occurred, display floating banner keeping previous result */}
            {replanErrorEnvelope && (
              <ErrorAlertView
                envelope={replanErrorEnvelope}
                onRetry={() => handleReplan(retryRequestRef.current || currentRequest)}
                onDismiss={() => {
                  setReplanErrorEnvelope(null);
                  retryRequestRef.current = null;
                }}
              />
            )}

            {/* Main Result Presentation */}
            {editNotice && <p role="status" className="preference-summary">{editNotice}</p>}
            <PlanResultView
              initialDay={editedDay}
              key={currentPlan.request_id}
              controls={
                <ReplanControlBar
                  currentRequest={currentRequest}
                  isRecalculating={isRecalculating}
                  retrySeconds={dataSourceMode === 'backend' ? retrySeconds : 0}
                  onApplyReplan={handleReplan}
                  onOpenDrawer={() => setIsEditDrawerOpen(true)}
                  onCancelReplan={isRecalculating ? handleCancelLoading : undefined}
                />
              }
              plan={currentPlan}
              request={currentRequest}
              onEditCriteria={() => setIsEditDrawerOpen(true)}
              onExport={handleExport}
              onQuickReplan={retrySeconds ? undefined : handleReplan}
              isRecalculating={isRecalculating}
              isRetainedPreviousPlan={!!replanErrorEnvelope && !!currentPlan}
            />
          </>
        )}
      </main>

      {/* Slide-over Edit Drawer (Thu An UX Specification) */}
      <EditCriteriaDrawer
        isOpen={isEditDrawerOpen}
        currentRequest={currentRequest}
        onClose={() => setIsEditDrawerOpen(false)}
        onSubmit={handleReplan}
        isLoading={isRecalculating}
        showLivePriceHint={dataSourceMode === 'backend' && backendStatus.dataMode === 'live'}
      />

      {/* Disambiguation Modal (Thu An UX Specification) */}
      {disambiguation && (
        <DisambiguationModal
          query={disambiguation.query}
          field={disambiguation.field}
          suggestions={disambiguation.suggestions}
          onSelect={handleSuggestionSelect}
          onCancel={() => setDisambiguation(null)}
        />
      )}
    </div>
  );
};

export default App;
