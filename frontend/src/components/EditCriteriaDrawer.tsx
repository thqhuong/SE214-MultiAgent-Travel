import { TripDialog } from './TripDialog';
import React from 'react';
import { PlanRequest } from '../types/plan';
import { TripInputForm } from './TripInputForm';

interface EditCriteriaDrawerProps {
  isOpen: boolean;
  currentRequest: PlanRequest;
  onClose: () => void;
  onSubmit: (updatedRequest: PlanRequest) => void;
  isLoading?: boolean;
  showLivePriceHint?: boolean;
}

export const EditCriteriaDrawer: React.FC<EditCriteriaDrawerProps> = ({
  isOpen,
  currentRequest,
  onClose,
  onSubmit,
  isLoading = false,
  showLivePriceHint = false,
}) => {
  if (!isOpen) return null;
  return (
    <TripDialog drawer title="Sửa điều kiện chuyến đi" onCancel={onClose}>
      <p>Lịch hiện tại được giữ lại cho đến khi có kết quả mới.</p>
      <TripInputForm initialValues={currentRequest} variant="drawer"
        onSubmit={onSubmit} onCancel={onClose} isLoading={isLoading} showLivePriceHint={showLivePriceHint} />
    </TripDialog>
  );
};
