import React, { useState, useRef, useEffect } from 'react';
import { PlanRequest, PlanResponse, ErrorEnvelope, AmbiguitySuggestion } from './types/plan';
import { mockFixtures } from './fixtures';
import { planService, MockScenario } from './services/planService';
import { Navbar, BackendStatus, ActiveAppView, LandingSectionId } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { TripInputForm } from './components/TripInputForm';
import { PlanningLoadingView } from './components/PlanningLoadingView';
import { PlanResultView } from './components/PlanResultView';
import { ErrorAlertView } from './components/ErrorAlertView';
import { DisambiguationModal } from './components/DisambiguationModal';
import { ReplanControlBar } from './components/ReplanControlBar';
import { EditCriteriaDrawer } from './components/EditCriteriaDrawer';

const parseUrlState = () => {
  if (typeof window === 'undefined') {
    return { initialView: 'LANDING' as ActiveAppView, showDevTools: false };
  }
  const params = new URLSearchParams(window.location.search);
  const showDevTools = params.get('devtools') === '1';
  const initialView: ActiveAppView = params.get('view') === 'planner' ? 'FORM' : 'LANDING';
  return { initialView, showDevTools };
};

export const App: React.FC = () => {
  const [{ initialView, showDevTools }] = useState(parseUrlState);

  const [dataSourceMode, setDataSourceMode] = useState<'backend' | 'mock'>(() => {
    if (!showDevTools) {
      planService.setUseMock(false);
      return 'backend';
    }
    return planService.isUsingMock() ? 'mock' : 'backend';
  });

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    isChecking: false,
    isOnline: false,
    message: 'Chưa kiểm tra',
  });

  const [currentScenario, setCurrentScenario] = useState<MockScenario>('complete_feasible');
  const [viewMode, setViewMode] = useState<ActiveAppView>(initialView);
  const [currentRequest, setCurrentRequest] = useState<PlanRequest>(mockFixtures.requests.roundTrip);
  const [currentPlan, setCurrentPlan] = useState<PlanResponse | null>(null);
  const [, setPreviousPlan] = useState<PlanResponse | null>(null);

  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [replanErrorEnvelope, setReplanErrorEnvelope] = useState<ErrorEnvelope | null>(null);

  const [serverBannerError, setServerBannerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Record<string, string> | undefined>(undefined);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const healthCheckControllerRef = useRef<AbortController | null>(null);
  const retryRequestRef = useRef<PlanRequest | null>(null);
  const requestSeqRef = useRef<number>(0);

  const [disambiguation, setDisambiguation] = useState<{
    isOpen: boolean;
    query: string;
    field: 'origin' | 'destination';
    suggestions: AmbiguitySuggestion[];
  } | null>(null);

  const syncHistory = (nextView: 'LANDING' | 'FORM') => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (nextView === 'FORM') {
      params.set('view', 'planner');
    } else {
      params.delete('view');
    }
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.pushState({ view: nextView }, '', nextUrl);
  };

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode(params.get('view') === 'planner' ? 'FORM' : 'LANDING');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  const checkBackendStatus = async () => {
    healthCheckControllerRef.current?.abort();
    const controller = new AbortController();
    healthCheckControllerRef.current = controller;
    setBackendStatus((prev) => ({ ...prev, isChecking: true }));
    const result = await planService.checkBackendHealth(controller.signal);
    if (controller.signal.aborted) return;
    setBackendStatus({
      isChecking: false,
      isOnline: result.ok,
      message: result.message,
      dataMode: result.dataMode,
    });
  };

  useEffect(() => {
    if (showDevTools && dataSourceMode === 'backend') {
      checkBackendStatus();
    }
  }, [showDevTools, dataSourceMode]);

  const handleDataSourceModeChange = (mode: 'backend' | 'mock') => {
    if (!showDevTools) return;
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
  };

  const handleNavigateLanding = () => {
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecalculating(false);
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setViewMode('LANDING');
    syncHistory('LANDING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPlanning = () => {
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setViewMode('FORM');
    syncHistory('FORM');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: LandingSectionId) => {
    if (viewMode !== 'LANDING') {
      setViewMode('LANDING');
      syncHistory('LANDING');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleUseSamplePreset = (preset: PlanRequest) => {
    setCurrentRequest(preset);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setReplanErrorEnvelope(null);
    setViewMode('FORM');
    syncHistory('FORM');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

    if (scenario === 'error_422_ambiguous') {
      const ambig = mockFixtures.errors.locationAmbiguous.error;
      const details = ambig.details as {
        field: 'origin' | 'destination';
        ambiguous_query: string;
        suggestions: AmbiguitySuggestion[];
      };
      setDisambiguation({
        isOpen: true,
        query: details.ambiguous_query,
        field: details.field,
        suggestions: details.suggestions || [],
      });
      return;
    }

    const reqToUse = scenario === 'complete_feasible_2d2p' ? mockFixtures.requests.roundTrip2d2p : currentRequest;
    if (scenario === 'complete_feasible_2d2p') {
      setCurrentRequest(mockFixtures.requests.roundTrip2d2p);
    }

    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (viewMode === 'RESULT' && currentPlan) {
      setIsRecalculating(true);
      try {
        const res = await planService.generatePlan(reqToUse, scenario, controller.signal);
        if (seq !== requestSeqRef.current) return;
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
        const res = await planService.generatePlan(reqToUse, scenario, controller.signal);
        if (seq !== requestSeqRef.current) return;
        setCurrentPlan(res);
        setViewMode('RESULT');
      } catch (err: any) {
        if (seq !== requestSeqRef.current) return;
        if (err.name === 'AbortError') return;

        if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
          const details = err.data.error.details as {
            field: 'origin' | 'destination';
            ambiguous_query: string;
            suggestions: AmbiguitySuggestion[];
          };
          setDisambiguation({
            isOpen: true,
            query: details.ambiguous_query,
            field: details.field,
            suggestions: details.suggestions || [],
          });
          setViewMode('FORM');
          return;
        }

        setServerBannerError(err.data?.error?.message || 'Có lỗi xảy ra khi gọi dịch vụ.');
        setViewMode('FORM');
      }
    }
  };

  const handleFormSubmit = async (req: PlanRequest) => {
    setCurrentRequest(req);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setReplanErrorEnvelope(null);

    const seq = ++requestSeqRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setViewMode('LOADING');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const res = await planService.generatePlan(req, currentScenario, controller.signal);
      if (seq !== requestSeqRef.current) return;
      setCurrentPlan(res);
      setViewMode('RESULT');
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      if (err.name === 'AbortError') {
        setViewMode('FORM');
        return;
      }

      if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
        const details = err.data.error.details as {
          field: 'origin' | 'destination';
          ambiguous_query: string;
          suggestions: AmbiguitySuggestion[];
        };
        setDisambiguation({
          isOpen: true,
          query: details.ambiguous_query,
          field: details.field,
          suggestions: details.suggestions || [],
        });
        setViewMode('FORM');
        return;
      }

      let errorMsg = err.data?.error?.message;
      if (!errorMsg) {
        if (err.status === 0 || !navigator.onLine) {
          errorMsg = 'Không thể kết nối tới máy chủ lập lịch trình. Vui lòng kiểm tra kết nối và thử lại.';
        } else {
          errorMsg = `Lỗi máy chủ (${err.status || 500}): Đã xảy ra sự cố khi gọi API tạo lịch trình.`;
        }
      }
      setServerBannerError(errorMsg);

      const fieldMap = extractFieldErrors(err.data?.error?.details, errorMsg);
      if (Object.keys(fieldMap).length > 0) {
        setServerFieldErrors(fieldMap);
      }

      setViewMode('FORM');
    }
  };

  const handleReplan = async (updatedRequest: PlanRequest) => {
    setIsEditDrawerOpen(false);
    setIsRecalculating(true);
    setReplanErrorEnvelope(null);
    setPreviousPlan(currentPlan);
    retryRequestRef.current = updatedRequest;

    const seq = ++requestSeqRef.current;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await planService.generatePlan(updatedRequest, currentScenario, controller.signal);
      if (seq !== requestSeqRef.current) return;
      setCurrentPlan(res);
      setCurrentRequest(updatedRequest);
      retryRequestRef.current = null;
      setIsRecalculating(false);
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      setIsRecalculating(false);
      if (err.name === 'AbortError') return;

      if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
        const details = err.data.error.details as {
          field: 'origin' | 'destination';
          ambiguous_query: string;
          suggestions: AmbiguitySuggestion[];
        };
        setDisambiguation({
          isOpen: true,
          query: details.ambiguous_query,
          field: details.field,
          suggestions: details.suggestions || [],
        });
        return;
      }

      if (err.data && err.data.error) {
        setReplanErrorEnvelope(err.data as ErrorEnvelope);
      } else {
        const isOffline = err.status === 0 || !navigator.onLine;
        setReplanErrorEnvelope({
          request_id: `err-${Date.now()}`,
          error: {
            code: isOffline ? 'PROVIDER_UNAVAILABLE' : 'PROVIDER_TIMEOUT',
            message: isOffline
              ? 'Mất kết nối tới máy chủ. Kết quả trước đó vẫn được giữ nguyên để bạn tham khảo.'
              : err.message || 'Tính toán lại không thành công. Kết quả trước đó vẫn được giữ nguyên.',
            retryable: true,
            details: null,
          },
        });
      }
    }
  };

  const handleCancelLoading = () => {
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecalculating(false);
    if (currentPlan) {
      setViewMode('RESULT');
    } else {
      setViewMode('FORM');
    }
  };

  const handleSuggestionSelect = (suggestion: AmbiguitySuggestion) => {
    if (!disambiguation) return;

    const baseRequest = retryRequestRef.current || currentRequest;
    const updatedRequest: PlanRequest = {
      ...baseRequest,
      [disambiguation.field]: {
        query: suggestion.query,
        province: suggestion.province,
      },
    };

    setDisambiguation(null);
    setCurrentRequest(updatedRequest);

    if (showDevTools) {
      setCurrentScenario('complete_feasible');
      planService.setMockScenario('complete_feasible');
    }

    if (viewMode === 'RESULT') {
      handleReplan(updatedRequest);
    } else {
      handleFormSubmit(updatedRequest);
    }
  };

  const handleResetToForm = () => {
    requestSeqRef.current++;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsRecalculating(false);
    setViewMode('FORM');
    syncHistory('FORM');
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExport = () => {
    if (!currentPlan) return;
    const blob = new Blob([JSON.stringify(currentPlan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vietroute_${currentPlan.request_id || 'itinerary'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <Navbar
        activeView={viewMode}
        onNavigateLanding={handleNavigateLanding}
        onStartPlanning={handleStartPlanning}
        onNavigateSection={handleNavigateSection}
        onReset={handleResetToForm}
        showDevTools={showDevTools}
        dataSourceMode={dataSourceMode}
        onDataSourceModeChange={handleDataSourceModeChange}
        backendStatus={backendStatus}
        onRefreshBackendStatus={checkBackendStatus}
        currentScenario={currentScenario}
        onScenarioChange={handleScenarioChange}
      />

      <main className="app-main">
        {viewMode === 'LANDING' && (
          <LandingPage
            onStartPlanning={handleStartPlanning}
            onUseSamplePreset={handleUseSamplePreset}
          />
        )}

        {viewMode !== 'LANDING' && (
          <div className="workspace-container">
            {viewMode === 'FORM' && (
              <TripInputForm
                initialValues={currentRequest}
                onSubmit={handleFormSubmit}
                onBackToLanding={handleNavigateLanding}
                isLoading={false}
                serverBannerError={serverBannerError}
                serverFieldErrors={serverFieldErrors}
              />
            )}

            {viewMode === 'LOADING' && (
              <PlanningLoadingView
                origin={currentRequest.origin.query}
                destination={currentRequest.destination.query}
                days={currentRequest.days}
                hasPreviousPlan={!!currentPlan}
                dataSourceMode={dataSourceMode}
                onCancel={handleCancelLoading}
              />
            )}

            {viewMode === 'RESULT' && currentPlan && (
              <>
                {replanErrorEnvelope && (
                  <ErrorAlertView
                    variant="banner"
                    envelope={replanErrorEnvelope}
                    onRetry={() => handleReplan(retryRequestRef.current || currentRequest)}
                    onDismiss={() => {
                      setReplanErrorEnvelope(null);
                      retryRequestRef.current = null;
                    }}
                  />
                )}

                <ReplanControlBar
                  currentRequest={currentRequest}
                  isRecalculating={isRecalculating}
                  onApplyReplan={handleReplan}
                  onOpenDrawer={() => setIsEditDrawerOpen(true)}
                  onCancelReplan={isRecalculating ? handleCancelLoading : undefined}
                />

                <PlanResultView
                  plan={currentPlan}
                  request={currentRequest}
                  onEditCriteria={() => setIsEditDrawerOpen(true)}
                  onExport={handleExport}
                  isRecalculating={isRecalculating}
                  isRetainedPreviousPlan={!!replanErrorEnvelope && !!currentPlan}
                />
              </>
            )}
          </div>
        )}
      </main>

      <EditCriteriaDrawer
        isOpen={isEditDrawerOpen}
        currentRequest={currentRequest}
        onClose={() => setIsEditDrawerOpen(false)}
        onSubmit={handleReplan}
        isLoading={isRecalculating}
      />

      {disambiguation && disambiguation.isOpen && (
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
