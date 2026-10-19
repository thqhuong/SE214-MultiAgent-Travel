import React, { useState } from 'react';
import { PlanRequest, PlanResponse, ErrorEnvelope } from './types/plan';
import { mockFixtures } from './fixtures';
import { planService, MockScenario } from './services/planService';
import { Navbar } from './components/Navbar';
import { TripInputForm } from './components/TripInputForm';
import { PlanningLoadingView } from './components/PlanningLoadingView';
import { PlanResultView } from './components/PlanResultView';
import { ErrorAlertView } from './components/ErrorAlertView';
import { DisambiguationModal, PlaceCandidate } from './components/DisambiguationModal';
import { ReplanControlBar } from './components/ReplanControlBar';

type ViewMode = 'FORM' | 'LOADING' | 'RESULT' | 'ERROR';

export const App: React.FC = () => {
  const [currentScenario, setCurrentScenario] = useState<MockScenario>('complete_feasible');
  const [viewMode, setViewMode] = useState<ViewMode>('RESULT');
  const [currentRequest, setCurrentRequest] = useState<PlanRequest>(mockFixtures.requests.roundTrip);
  const [currentPlan, setCurrentPlan] = useState<PlanResponse | null>(mockFixtures.responses.completeFeasible);
  const [previousPlan, setPreviousPlan] = useState<PlanResponse | null>(null);
  const [currentError, setCurrentError] = useState<ErrorEnvelope | null>(null);
  const [isRecalculating, setIsRecalculating] = useState<boolean>(false);
  const [replanError, setReplanError] = useState<string | null>(null);

  // Disambiguation modal state
  const [disambiguation, setDisambiguation] = useState<{
    isOpen: boolean;
    query: string;
    field: 'origin' | 'destination';
    candidates: PlaceCandidate[];
  } | null>(null);

  /**
   * Directly switch scenarios from the Navbar dropdown
   */
  const handleScenarioChange = async (scenario: MockScenario) => {
    setCurrentScenario(scenario);
    planService.setMockScenario(scenario);
    setReplanError(null);

    // If ambiguous scenario chosen, immediately demonstrate the disambiguation modal
    if (scenario === 'error_422_ambiguous') {
      const ambig = mockFixtures.errors.locationAmbiguous.error;
      const details = ambig.details as { field: 'origin' | 'destination'; ambiguous_query: string; candidates: PlaceCandidate[] };
      setDisambiguation({
        isOpen: true,
        query: details.ambiguous_query,
        field: details.field,
        candidates: details.candidates,
      });
      return;
    }

    // For other scenarios, simulate fetching
    setViewMode('LOADING');
    try {
      const res = await planService.generatePlan(currentRequest, scenario);
      setCurrentPlan(res);
      setViewMode('RESULT');
    } catch (err: any) {
      if (err.data && err.data.error) {
        setCurrentError(err.data as ErrorEnvelope);
      } else {
        setCurrentError({
          request_id: `err-${Date.now()}`,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Đã xảy ra lỗi không xác định trong quá trình xử lý.',
            retryable: true,
            details: null,
          },
        });
      }
      setViewMode('ERROR');
    }
  };

  /**
   * Handle form submission
   */
  const handleFormSubmit = async (req: PlanRequest) => {
    setCurrentRequest(req);
    setViewMode('LOADING');
    setReplanError(null);

    try {
      const res = await planService.generatePlan(req, currentScenario);
      setCurrentPlan(res);
      setViewMode('RESULT');
    } catch (err: any) {
      if (err.status === 422 && err.data?.error?.code === 'LOCATION_AMBIGUOUS') {
        const details = err.data.error.details as { field: 'origin' | 'destination'; ambiguous_query: string; candidates: PlaceCandidate[] };
        setDisambiguation({
          isOpen: true,
          query: details.ambiguous_query,
          field: details.field,
          candidates: details.candidates,
        });
        setViewMode('FORM');
        return;
      }

      if (err.data && err.data.error) {
        setCurrentError(err.data as ErrorEnvelope);
      } else {
        setCurrentError({
          request_id: `err-${Date.now()}`,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Lỗi kết nối máy chủ.',
            retryable: true,
            details: null,
          },
        });
      }
      setViewMode('ERROR');
    }
  };

  /**
   * Handle recalculation (Replan) with retention of previous plan on failure
   */
  const handleReplan = async (updatedRequest: PlanRequest) => {
    setIsRecalculating(true);
    setReplanError(null);
    setPreviousPlan(currentPlan);

    try {
      const res = await planService.generatePlan(updatedRequest, currentScenario);
      setCurrentPlan(res);
      setCurrentRequest(updatedRequest);
      setIsRecalculating(false);
    } catch (err: any) {
      setIsRecalculating(false);
      const errMsg =
        err?.data?.error?.message ||
        'Không thể tính toán lại với thông số mới. Kế hoạch trước đó vẫn được giữ nguyên.';
      setReplanError(errMsg);
    }
  };

  /**
   * Disambiguation candidate selected
   */
  const handleCandidateSelect = (candidate: PlaceCandidate) => {
    if (!disambiguation) return;

    const updatedRequest: PlanRequest = {
      ...currentRequest,
      [disambiguation.field]: {
        query: candidate.name,
        province: candidate.province,
      },
    };

    setDisambiguation(null);
    setCurrentRequest(updatedRequest);
    // After resolving ambiguity, generate plan with feasible scenario
    setCurrentScenario('complete_feasible');
    planService.setMockScenario('complete_feasible');
    handleFormSubmit(updatedRequest);
  };

  const handleReset = () => {
    setViewMode('FORM');
    setCurrentError(null);
    setReplanError(null);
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
        currentScenario={currentScenario}
        onScenarioChange={handleScenarioChange}
        onReset={handleReset}
      />

      <main className="main-content" style={{ padding: '24px 20px 80px 20px', maxWidth: '1280px', margin: '0 auto' }}>
        {viewMode === 'FORM' && (
          <TripInputForm
            initialValues={currentRequest}
            onSubmit={handleFormSubmit}
            isLoading={false}
          />
        )}

        {viewMode === 'LOADING' && (
          <PlanningLoadingView
            origin={currentRequest.origin.query}
            destination={currentRequest.destination.query}
            days={currentRequest.days}
            hasPreviousPlan={!!currentPlan}
          />
        )}

        {viewMode === 'RESULT' && currentPlan && (
          <>
            <ReplanControlBar
              currentRequest={currentRequest}
              isRecalculating={isRecalculating}
              replanError={replanError}
              onApplyReplan={handleReplan}
              onCancel={() => setReplanError(null)}
            />

            <PlanResultView
              plan={currentPlan}
              request={currentRequest}
              onEditCriteria={() => setViewMode('FORM')}
              onExport={handleExport}
              isRecalculating={isRecalculating}
            />
          </>
        )}

        {viewMode === 'ERROR' && currentError && (
          <ErrorAlertView
            envelope={currentError}
            onRetry={() => handleFormSubmit(currentRequest)}
            onBackToForm={() => setViewMode('FORM')}
            retainedPlanTitle={
              previousPlan?.resolved_locations
                ? `${previousPlan.resolved_locations.origin.name} (${previousPlan.resolved_locations.origin.province}) → ${previousPlan.resolved_locations.destination.name} (${previousPlan.resolved_locations.destination.province}) - ${previousPlan.days.length} ngày`
                : null
            }
          />
        )}
      </main>

      {/* Disambiguation Modal */}
      {disambiguation && disambiguation.isOpen && (
        <DisambiguationModal
          query={disambiguation.query}
          field={disambiguation.field}
          candidates={disambiguation.candidates}
          onSelect={handleCandidateSelect}
          onCancel={() => setDisambiguation(null)}
        />
      )}
    </div>
  );
};

export default App;
