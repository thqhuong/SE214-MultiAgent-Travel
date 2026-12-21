import { type ApiErrorDetail, PlanRequest, PREFERENCE_NOTE_LIMIT } from '../types/plan';

export type FieldErrors = Partial<Record<string, string>>;

// The API returns paths such as constraints.day_end. The form uses flat field names.
function formField(path: string): string {
  const [group, field, detail, bound] = path.split('.');
  if (field && (group === 'constraints' || group === 'cost_preferences')) return field;
  if (group === 'transport' && detail === 'label') return field + '_label';
  if (group === 'price_assumptions' && field) {
    const cost = field === 'food_per_person_meal_vnd' ? 'price_food'
      : field === 'stay_per_room_night_vnd' ? 'price_stay' : group;
    if (detail === 'assumption') return cost + '_assumption';
    return bound === 'upper' ? cost + '_upper' : cost;
  }
  return group;
}

export function extractFieldErrors(details: ApiErrorDetail['details'], fallback: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!details) return errors;
  const items = Array.isArray(details.field_errors) ? details.field_errors : [details];
  for (const item of items) {
    if (!item?.field || typeof item.field !== 'string') continue;
    const message = typeof item.message === 'string' && item.message ? item.message : fallback;
    errors[formField(item.field)] ??= message;
  }
  return errors;
}

export interface ValidationResult {
  isValid: boolean;
  errors: FieldErrors;
  warnings: FieldErrors;
}

const CONTACT_REGEX = /@|\d{7,}/;
const PHONE_NUMBER_REGEX = /(?<!\d)\+?\d(?:[\s().-]*\d){8,}(?!\d)/;
const STREET_ADDRESS_REGEX = /(?:^|,\s*)(?:(?:số|so)\s+)?\d+[a-z]?(?:[/\-]\d+[a-z]?)*\s+(?=[\p{L}])/iu;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function hasContactDetails(text: string): boolean {
  return CONTACT_REGEX.test(text) || PHONE_NUMBER_REGEX.test(text);
}

function hasPrivatePlaceDetails(text: string): boolean {
  return hasContactDetails(text) || STREET_ADDRESS_REGEX.test(text);
}

/**
 * Shared validator based on Thu An's frontend-spec-v1.md (Part 2)
 * Matches contract v1 schemas and rules 100%.
 */
export function validatePlanRequest(request: PlanRequest, referenceDate = new Date()): ValidationResult {
  const errors: FieldErrors = {};
  const warnings: FieldErrors = {};

  // 1. Origin
  const originQuery = request.origin?.query?.trim() || '';
  if (!originQuery) {
    errors.origin = 'Vui lòng nhập điểm xuất phát.';
  } else if (originQuery.length < 2 || originQuery.length > 120) {
    errors.origin = 'Điểm xuất phát phải từ 2 đến 120 ký tự.';
  } else if (hasPrivatePlaceDetails(originQuery)) {
    errors.origin = 'Điểm xuất phát không được chứa thông tin liên hệ hoặc địa chỉ số nhà riêng.';
  }

  // 2. Destination
  const destQuery = request.destination?.query?.trim() || '';
  if (!destQuery) {
    errors.destination = 'Vui lòng nhập điểm đến du lịch.';
  } else if (destQuery.length < 2 || destQuery.length > 120) {
    errors.destination = 'Điểm đến du lịch phải từ 2 đến 120 ký tự.';
  } else if (hasPrivatePlaceDetails(destQuery)) {
    errors.destination = 'Điểm đến không được chứa thông tin liên hệ hoặc địa chỉ số nhà riêng.';
  }

  // 3. Days
  const days = request.days;
  if (!Number.isInteger(days) || days < 1 || days > 5) {
    errors.days = 'Số ngày du lịch phải từ 1 đến 5 ngày.';
  }

  // 4. Travelers
  const travelers = request.travelers;
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 10) {
    errors.travelers = 'Số lượng khách phải là số nguyên từ 1 đến 10 người.';
  }

  // 5. Budget VND
  const budget = request.budget_vnd;
  if (!Number.isInteger(budget) || budget <= 0) {
    errors.budget_vnd = 'Ngân sách phải là số tiền nguyên dương (VND).';
  }

  const note = request.preference_note?.trim();
  if (note && (note.length > PREFERENCE_NOTE_LIMIT || /@|https?:\/\/|www\.|\d{7}|\d(?:[\s().-]*\d){8}|(?:số nhà|địa chỉ|dia chi|so nha)\s*:?\s*\d/iu.test(note))) {
    errors.preference_note = `Ghi chú tối đa ${PREFERENCE_NOTE_LIMIT} ký tự. Bỏ thông tin liên hệ, địa chỉ riêng và liên kết.`;
  }

  // 6. Interests
  const interests = request.interests || [];
  if (interests.length > 5) {
    errors.interests = 'Chỉ được chọn tối đa 5 thẻ sở thích du lịch.';
  }

  // 7. Transport Intercity
  const intercity = request.transport?.intercity;
  if (intercity?.preference === 'other') {
    const label = intercity.label?.trim() || '';
    if (!label) {
      errors.intercity_label = 'Vui lòng nhập tên phương tiện liên tỉnh bạn muốn đi.';
    } else if (label.length < 2 || label.length > 40) {
      errors.intercity_label = 'Tên phương tiện liên tỉnh phải từ 2 đến 40 ký tự.';
    } else if (hasContactDetails(label)) {
      errors.intercity_label = 'Không ghi thông tin liên hệ vào tên phương tiện.';
    }
  }

  // 8. Transport Local
  const local = request.transport?.local;
  if (local?.preference === 'other') {
    const label = local.label?.trim() || '';
    if (!label) {
      errors.local_label = 'Vui lòng nhập tên phương tiện tại chỗ bạn muốn đi.';
    } else if (label.length < 2 || label.length > 40) {
      errors.local_label = 'Tên phương tiện tại chỗ phải từ 2 đến 40 ký tự.';
    } else if (hasContactDetails(label)) {
      errors.local_label = 'Không ghi thông tin liên hệ vào tên phương tiện.';
    }
  }

  // 9. Constraints (if provided)
  const constraints = request.constraints;
  if (constraints) {
    const start = constraints.day_start;
    const end = constraints.day_end;
    const departure = constraints.intercity_departure_time?.trim();

    if (departure && !TIME_REGEX.test(departure)) {
      errors.intercity_departure_time = 'Giờ xuất phát liên tỉnh phải theo định dạng HH:mm.';
    } else if (departure && TIME_REGEX.test(end) && departure >= end) {
      errors.intercity_departure_time = 'Giờ xuất phát liên tỉnh phải trước giờ kết thúc trong ngày.';
    }

    if (!TIME_REGEX.test(start) || !TIME_REGEX.test(end)) {
      errors.day_window = 'Giờ phải có định dạng HH:mm từ 00:00 đến 23:59.';
    } else if (start >= end) {
      errors.day_window = 'Giờ bắt đầu phải sớm hơn giờ kết thúc.';
    }

    if (
      !Number.isInteger(constraints.max_daily_travel_minutes) ||
      constraints.max_daily_travel_minutes < 30 ||
      constraints.max_daily_travel_minutes > 720
    ) {
      errors.max_daily_travel_minutes = 'Thời gian di chuyển tối đa trong ngày phải từ 30 đến 720 phút.';
    }

    if (
      !Number.isInteger(constraints.transfer_buffer_minutes) ||
      constraints.transfer_buffer_minutes < 0 ||
      constraints.transfer_buffer_minutes > 60
    ) {
      errors.transfer_buffer_minutes = 'Thời gian đệm cho mỗi chặng phải từ 0 đến 60 phút.';
    }

    if (
      !Number.isInteger(constraints.min_break_minutes_per_day) ||
      constraints.min_break_minutes_per_day < 0 ||
      constraints.min_break_minutes_per_day > 180
    ) {
      errors.min_break_minutes_per_day = 'Thời gian nghỉ tối thiểu mỗi ngày phải từ 0 đến 180 phút.';
    }
  }

  // 10. Cost Preferences
  const costPrefs = request.cost_preferences;
  if (costPrefs) {
    if (!Number.isInteger(costPrefs.room_people) || costPrefs.room_people < 1 || costPrefs.room_people > 4) {
      errors.room_people = 'Quy ước phòng phải là số nguyên từ 1 đến 4 người/phòng.';
    }
    if (
      !Number.isInteger(costPrefs.meals_per_person_per_day) ||
      costPrefs.meals_per_person_per_day < 1 ||
      costPrefs.meals_per_person_per_day > 3
    ) {
      errors.meals_per_person_per_day = 'Số bữa ăn mỗi ngày phải là số nguyên từ 1 đến 3 bữa.';
    }
  }

  // 11. Price Assumptions
  const priceAssumptions = request.price_assumptions;
  if (priceAssumptions) {
    const validatePrice = (key: 'food' | 'stay', item: any) => {
      if (!item) return;
      const lower = item.range_vnd?.lower;
      const upper = item.range_vnd?.upper;
      const assumption = item.assumption?.trim() || '';

      if (!Number.isInteger(lower) || !Number.isInteger(upper) || lower < 0 || upper < 0) {
        errors[`price_${key}`] = 'Mức giá ước tính phải là số nguyên không âm (VND).';
      } else if (lower > upper) {
        errors[`price_${key}`] = 'Mức giá tối thiểu không được lớn hơn mức giá tối đa.';
      }

      if (assumption.length < 2 || assumption.length > 200) {
        errors[`price_${key}_assumption`] = 'Ghi chú mức giá phải từ 2 đến 200 ký tự.';
      } else if (hasContactDetails(assumption)) {
        errors[`price_${key}_assumption`] = 'Ghi chú mức giá không được chứa thông tin liên hệ.';
      }
    };

    validatePrice('food', priceAssumptions.food_per_person_meal_vnd);
    validatePrice('stay', priceAssumptions.stay_per_room_night_vnd);
  }

  // 12. Start Date
  if (request.start_date) {
    if (!DATE_REGEX.test(request.start_date)) {
      errors.start_date = 'Ngày khởi hành phải đúng chuẩn Năm-Tháng-Ngày (YYYY-MM-DD) và là ngày hợp lệ.';
    } else {
      const [y, m, d] = request.start_date.split('-').map(Number);
      const utc = new Date(Date.UTC(y, m - 1, d));
      const isRealDate =
        utc.getUTCFullYear() === y &&
        utc.getUTCMonth() === m - 1 &&
        utc.getUTCDate() === d;
      if (!isRealDate) {
        errors.start_date = 'Ngày khởi hành phải đúng chuẩn Năm-Tháng-Ngày (YYYY-MM-DD) và là ngày hợp lệ.';
      } else {
        const tripDays = Number.isInteger(days) && days >= 1 ? days : 1;
        const maxUtcMs = Date.UTC(9999, 11, 31);
        if (utc.getTime() + (tripDays - 1) * 86_400_000 > maxUtcMs) {
          errors.start_date = 'Ngày khởi hành và số ngày đi vượt quá giới hạn lịch hỗ trợ (31/12/9999).';
        } else {
          const todayStr = referenceDate.toISOString().slice(0, 10);
          if (request.start_date < todayStr) {
            warnings.start_date = 'Lưu ý: ngày khởi hành nằm trong quá khứ.';
          }
        }
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}
