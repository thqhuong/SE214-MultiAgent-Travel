import type { PlanRequest } from '../types/plan';
import { constraints as defaults } from './request_round_trip.json';

interface SampleStop {
  time: string;
  title: string;
}

interface SampleDay {
  dayNumber: number;
  label: string;
  stops: SampleStop[];
}

interface SampleShowcase {
  id: string;
  tabLabel: string;
  days: SampleDay[];
  presetRequest: PlanRequest;
}

export const showcases: SampleShowcase[] = [
  {
    id: 'hanoi-ninhbinh',
    tabLabel: 'Hà Nội → Ninh Bình',
    days: [
      {
        dayNumber: 1,
        label: 'Ngày 1',
        stops: [
          {
            time: '07:00',
            title: 'Xuất phát từ trung tâm Hà Nội',
          },
          {
            time: '08:50',
            title: 'Quần thể danh thắng Tràng An',
          },
          {
            time: '11:30',
            title: 'Ăn trưa với đặc sản dê núi',
          },
          {
            time: '14:00',
            title: 'Hang Múa – Đỉnh Ngọa Long',
          },
          { time: '17:30', title: 'Ăn tối ở trung tâm Ninh Bình' },
          { time: '18:50', title: 'Dạo Phố cổ Hoa Lư bên hồ Kỳ Lân' },
          { time: '20:20', title: 'Về nơi lưu trú' },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        stops: [
          {
            time: '08:00',
            title: 'Bến thuyền Tam Cốc – Bích Động',
          },
          {
            time: '10:30',
            title: 'Khu di tích lịch sử Cố đô Hoa Lư',
          },
          {
            time: '12:30',
            title: 'Nghỉ trưa và trả phòng',
          },
          {
            time: '14:30',
            title: 'Khởi hành trở về Hà Nội',
          },
          { time: '16:00', title: 'Về đến Hà Nội' },
        ],
      },
    ],
    presetRequest: {
      origin: { query: 'Hà Nội', province: 'Hà Nội' },
      destination: { query: 'Ninh Bình', province: 'Ninh Bình' },
      trip_type: 'round_trip',
      days: 2,
      travelers: 4,
      budget_vnd: 6000000,
      interests: ['culture', 'food', 'nature'],
      transport: {
        intercity: { preference: 'car', label: null },
        local: { preference: 'car', label: null },
      },
      constraints: {
        day_start: defaults.day_start,
        day_end: defaults.day_end,
        max_daily_travel_minutes: defaults.max_daily_travel_minutes,
        transfer_buffer_minutes: 15,
        min_break_minutes_per_day: 60,
      },
      cost_preferences: {
        room_people: 2,
        meals_per_person_per_day: 3,
      },
      price_assumptions: null,
      start_date: null,
    },
  },
  {
    id: 'haichau-sontra',
    tabLabel: 'Hải Châu → Sơn Trà',
    days: [
      {
        dayNumber: 1,
        label: 'Ngày 1',
        stops: [
          {
            time: '08:00',
            title: 'Xuất phát từ quận Hải Châu qua cầu Rồng',
          },
          {
            time: '08:45',
            title: 'Chùa Linh Ứng – Bãi Bụt Sơn Trà',
          },
          {
            time: '11:30',
            title: 'Nghỉ trưa & thưởng thức hải sản Thọ Quang',
          },
          {
            time: '15:30',
            title: 'Biển Mỹ Khê & nhận phòng ven biển',
          },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        stops: [
          {
            time: '07:30',
            title: 'Làng chài Mân Thái buổi sớm',
          },
          {
            time: '09:15',
            title: 'Cung đường Bãi Bắc – Đỉnh Bàn Cờ',
          },
          {
            time: '12:00',
            title: 'Đặc sản địa phương & trở về Hải Châu',
          },
        ],
      },
    ],
    presetRequest: {
      origin: { query: 'Hải Châu', province: 'Đà Nẵng' },
      destination: { query: 'Sơn Trà', province: 'Đà Nẵng' },
      trip_type: 'round_trip',
      days: 2,
      travelers: 2,
      budget_vnd: 4500000,
      interests: ['nature', 'relaxation', 'food'],
      transport: {
        intercity: { preference: 'motorbike', label: null },
        local: { preference: 'motorbike', label: null },
      },
      constraints: {
        day_start: defaults.day_start,
        day_end: defaults.day_end,
        max_daily_travel_minutes: 180,
        transfer_buffer_minutes: 15,
        min_break_minutes_per_day: 60,
      },
      cost_preferences: {
        room_people: 2,
        meals_per_person_per_day: 3,
      },
      price_assumptions: null,
      start_date: null,
    },
  },
  {
    id: 'hcm-cantho',
    tabLabel: 'TP.HCM → Cần Thơ',
    days: [
      {
        dayNumber: 1,
        label: 'Ngày 1',
        stops: [
          {
            time: '08:00',
            title: 'Xuất phát từ TP. Hồ Chí Minh đi Cần Thơ',
          },
          {
            time: '12:15',
            title: 'Nhận phòng & ăn trưa tại trung tâm Ninh Kiều',
          },
          {
            time: '15:00',
            title: 'Nhà cổ Bình Thủy & dạo bến Ninh Kiều chiều tối',
          },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        stops: [
          {
            time: '06:00',
            title: 'Tham quan Chợ nổi Cái Răng bằng thuyền',
          },
          {
            time: '09:00',
            title: 'Vườn trái cây & lò hủ tiếu truyền thống',
          },
          {
            time: '14:30',
            title: 'Thiền viện Trúc Lâm Phương Nam',
          },
        ],
      },
      {
        dayNumber: 3,
        label: 'Ngày 3',
        stops: [
          {
            time: '08:30',
            title: 'Khám phá Cồn Sơn sông Hậu',
          },
          {
            time: '12:00',
            title: 'Nghỉ trưa & hoàn tất lịch trình tại Cần Thơ',
          },
        ],
      },
    ],
    presetRequest: {
      origin: { query: 'Thành phố Hồ Chí Minh', province: 'Thành phố Hồ Chí Minh' },
      destination: { query: 'Cần Thơ', province: 'Cần Thơ' },
      trip_type: 'one_way',
      days: 3,
      travelers: 4,
      budget_vnd: 8500000,
      interests: ['culture', 'food', 'nature'],
      transport: {
        intercity: { preference: 'car', label: null },
        local: { preference: 'car', label: null },
      },
      constraints: {
        day_start: defaults.day_start,
        day_end: defaults.day_end,
        max_daily_travel_minutes: 300,
        transfer_buffer_minutes: 15,
        min_break_minutes_per_day: 60,
      },
      cost_preferences: {
        room_people: 2,
        meals_per_person_per_day: 3,
      },
      price_assumptions: null,
      start_date: null,
    },
  },
];
