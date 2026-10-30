import React, { useState, useRef, useEffect } from 'react';
import { PlanRequest, PlanResponse, ErrorEnvelope, AmbiguitySuggestion } from './types/plan';
import { mockFixtures } from './fixtures';
import { planService, MockScenario } from './services/planService';
import { Navbar, BackendStatus } from './components/Navbar';
import { TripInputForm } from './components/TripInputForm';
import { PlanningLoadingView } from './components/PlanningLoadingView';
import { PlanResultView } from './components/PlanResultView';
import { ErrorAlertView } from './components/ErrorAlertView';
import { DisambiguationModal } from './components/DisambiguationModal';
import { ReplanControlBar } from './components/ReplanControlBar';
import { EditCriteriaDrawer } from './components/EditCriteriaDrawer';

type ViewMode = 'FORM' | 'LOADING' | 'RESULT';

export const App: React.FC = () => {
  // Data source mode: 'backend' (/api/v2 live/fixture backend) or 'mock' (pure frontend fixtures)
  const [dataSourceMode, setDataSourceMode] = useState<'backend' | 'mock'>(() =>
    planService.isUsingMock() ? 'mock' : 'backend'
  );

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    isChecking: false,
    isOnline: false,
    message: 'Chưa kiểm tra',
  });

  const [currentScenario, setCurrentScenario] = useState<MockScenario>('complete_feasible');
  const [viewMode, setViewMode] = useState<ViewMode>('RESULT');
  const [currentRequest, setCurrentRequest] = useState<PlanRequest>(mockFixtures.requests.roundTrip);
  const [currentPlan, setCurrentPlan] = useState<PlanResponse | null>(mockFixtures.responses.completeFeasible);
  const [previousPlan, setPreviousPlan] = useState<PlanResponse | null>(null);

  // Recalculation & In-Context Error states (Banner on Result View)
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [replanErrorEnvelope, setReplanErrorEnvelope] = useState<ErrorEnvelope | null>(null);

  // Initial Submit Error states (Banner on Form View - Never lost user input!)
  const [serverBannerError, setServerBannerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<Record<string, string> | undefined>(undefined);

  // Edit Drawer state
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);

  // Cancellation controller ref
  const abortControllerRef = useRef<AbortController | null>(null);

  // Disambiguation modal state
  const [disambiguation, setDisambiguation] = useState<{
    isOpen: boolean;
    query: string;
    field: 'origin' | 'destination';
    suggestions: AmbiguitySuggestion[];
  } | null>(null);

  /**
   * Health check / ping to backend
   */
  const checkBackendStatus = async () => {
    setBackendStatus((prev) => ({ ...prev, isChecking: true }));
    const result = await planService.checkBackendHealth();
    setBackendStatus({
      isChecking: false,
      isOnline: result.ok,
      message: result.message,
      dataMode: result.dataMode,
    });
  };

  useEffect(() => {
    if (dataSourceMode === 'backend') {
      checkBackendStatus();
    }
  }, [dataSourceMode]);

  const handleDataSourceModeChange = (mode: 'backend' | 'mock') => {
    setDataSourceMode(mode);
    planService.setUseMock(mode === 'mock');
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    if (mode === 'backend') {
      checkBackendStatus();
    }
  };

  /**
   * Switch scenarios from the Navbar dropdown
   */
  const handleScenarioChange = async (scenario: MockScenario) => {
    setCurrentScenario(scenario);
    planService.setMockScenario(scenario);
    setReplanErrorEnvelope(null);
    setServerBannerError(null);

    // If ambiguous scenario chosen, immediately demonstrate the disambiguation modal
    if (scenario === 'error_422_ambiguous') {
      const ambig = mockFixtures.errors.locationAmbiguous.error;
      const details = ambig.details as { field: 'origin' | 'destination'; ambiguous_query: string; suggestions: AmbiguitySuggestion[] };
      setDisambiguation({
        isOpen: true,
        query: details.ambiguous_query,
        field: details.field,
        suggestions: details.suggestions || [],
      });
      return;
    }

    // Cancel any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Simulate recalculation if already viewing a result, or loading if in form view
    if (viewMode === 'RESULT' && currentPlan) {
      setIsRecalculating(true);
      try {
        const res = await planService.generatePlan(currentRequest, scenario, controller.signal);
        setCurrentPlan(res);
        setIsRecalculating(false);
      } catch (err: any) {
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
        const res = await planService.generatePlan(currentRequest, scenario, controller.signal);
        setCurrentPlan(res);
        setViewMode('RESULT');
      } catch (err: any) {
        if (err.name === 'AbortError') return;

        if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
          const details = err.data.error.details as { field: 'origin' | 'destination'; ambiguous_query: string; suggestions: AmbiguitySuggestion[] };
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

  /**
   * Handle initial form submission (from Page Form)
   */
  const handleFormSubmit = async (req: PlanRequest) => {
    setCurrentRequest(req);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
    setReplanErrorEnvelope(null);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setViewMode('LOADING');

    try {
      const res = await planService.generatePlan(req, currentScenario, controller.signal);
      setCurrentPlan(res);
      setViewMode('RESULT');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setViewMode('FORM');
        return;
      }

      if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
        const details = err.data.error.details as { field: 'origin' | 'destination'; ambiguous_query: string; suggestions: AmbiguitySuggestion[] };
        setDisambiguation({
          isOpen: true,
          query: details.ambiguous_query,
          field: details.field,
          suggestions: details.suggestions || [],
        });
        setViewMode('FORM');
        return;
      }

      // Per Thu An spec: Form submissions preserve ALL entered data, showing banner atop form!
      const errorMsg = err.data?.error?.message || 'Đã xảy ra sự cố khi điều phối Multi-Agent.';
      setServerBannerError(errorMsg);

      if (err.status === 422 && err.data?.error?.details?.field) {
        setServerFieldErrors({ [err.data.error.details.field]: errorMsg });
      }

      setViewMode('FORM');
    }
  };

  /**
   * Handle recalculation (Replan) with 100% retention of previous plan on failure
   */
  const handleReplan = async (updatedRequest: PlanRequest) => {
    setIsEditDrawerOpen(false); // Close drawer smoothly
    setIsRecalculating(true);
    setReplanErrorEnvelope(null);
    setPreviousPlan(currentPlan); // Backup previous plan

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await planService.generatePlan(updatedRequest, currentScenario, controller.signal);
      setCurrentPlan(res);
      setCurrentRequest(updatedRequest);
      setIsRecalculating(false);
    } catch (err: any) {
      setIsRecalculating(false);
      if (err.name === 'AbortError') return;

      if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
        const details = err.data.error.details as { field: 'origin' | 'destination'; ambiguous_query: string; suggestions: AmbiguitySuggestion[] };
        setDisambiguation({
          isOpen: true,
          query: details.ambiguous_query,
          field: details.field,
          suggestions: details.suggestions || [],
        });
        return;
      }

      // Per Thu An UX invariant: Retain 100% of previous result, display banner with Retry & Dismiss!
      if (err.data && err.data.error) {
        setReplanErrorEnvelope(err.data as ErrorEnvelope);
      } else {
        setReplanErrorEnvelope({
          request_id: `err-${Date.now()}`,
          error: {
            code: 'PROVIDER_TIMEOUT',
            message: 'Tính toán lại không thành công do quá thời gian xử lý.',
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
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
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
      ...currentRequest,
      [disambiguation.field]: {
        query: suggestion.query,
        province: suggestion.province,
      },
    };

    setDisambiguation(null);
    setCurrentRequest(updatedRequest);

    // After resolving ambiguity, continue with feasible plan
    setCurrentScenario('complete_feasible');
    planService.setMockScenario('complete_feasible');

    if (viewMode === 'RESULT') {
      handleReplan(updatedRequest);
    } else {
      handleFormSubmit(updatedRequest);
    }
  };

  const handleResetToForm = () => {
    setViewMode('FORM');
    setReplanErrorEnvelope(null);
    setServerBannerError(null);
    setServerFieldErrors(undefined);
  };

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
        onReset={handleResetToForm}
      />

      <main className="main-content" style={{ padding: '24px 20px 80px 20px', maxWidth: '1280px', margin: '0 auto' }}>
        {/* VIEW MODE 1: FORM */}
        {viewMode === 'FORM' && (
          <TripInputForm
            initialValues={currentRequest}
            onSubmit={handleFormSubmit}
            isLoading={false}
            serverBannerError={serverBannerError}
            serverFieldErrors={serverFieldErrors}
          />
        )}

        {/* VIEW MODE 2: LOADING */}
        {viewMode === 'LOADING' && (
          <PlanningLoadingView
            origin={currentRequest.origin.query}
            destination={currentRequest.destination.query}
            days={currentRequest.days}
            hasPreviousPlan={!!currentPlan}
            onCancel={handleCancelLoading}
          />
        )}

        {/* VIEW MODE 3: RESULT */}
        {viewMode === 'RESULT' && currentPlan && (
          <>
            {/* If recalculation error occurred, display floating banner keeping previous result */}
            {replanErrorEnvelope && (
              <ErrorAlertView
                variant="banner"
                envelope={replanErrorEnvelope}
                onRetry={() => handleReplan(currentRequest)}
                onDismiss={() => setReplanErrorEnvelope(null)}
              />
            )}

            {/* Quick Replan Control Bar with Drawer trigger */}
            <ReplanControlBar
              currentRequest={currentRequest}
              isRecalculating={isRecalculating}
              onApplyReplan={handleReplan}
              onOpenDrawer={() => setIsEditDrawerOpen(true)}
            />

            {/* Main Result Presentation */}
            <PlanResultView
              plan={currentPlan}
              request={currentRequest}
              onEditCriteria={() => setIsEditDrawerOpen(true)}
              onExport={handleExport}
              isRecalculating={isRecalculating}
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
      />

      {/* Disambiguation Modal (Thu An UX Specification) */}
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
