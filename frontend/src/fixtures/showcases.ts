import type { PlanRequest } from '../types/plan';

interface SampleStop {
  time: string;
  title: string;
  meta: string;
}

interface SampleDay {
  dayNumber: number;
  label: string;
  theme: string;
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
        theme: 'Di sản Tràng An & Cố đô Hoa Lư',
        stops: [
          {
            time: '07:30',
            title: 'Xuất phát từ trung tâm Hà Nội',
            meta: 'Cao tốc Pháp Vân – Ninh Bình (~100–130 phút · đệm 15 phút)',
          },
          {
            time: '09:45',
            title: 'Quần thể danh thắng Tràng An',
            meta: 'Tuyến đò hang Sáng – hang Tối · Thời lượng 180 phút',
          },
          {
            time: '13:00',
            title: 'Nghỉ trưa & thưởng thức đặc sản dê núi',
            meta: 'Khu vực Trường Yên · Thời lượng nghỉ 75 phút',
          },
          {
            time: '14:45',
            title: 'Khu di tích lịch sử Cố đô Hoa Lư',
            meta: 'Đền vua Đinh – vua Lê · Thời lượng 90 phút',
          },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        theme: 'Tam Cốc – Bích Động & Hang Múa',
        stops: [
          {
            time: '08:00',
            title: 'Bến thuyền Tam Cốc – Bích Động',
            meta: 'Du ngoạn sông Ngô Đồng buổi sáng · Thời lượng 120 phút',
          },
          {
            time: '10:30',
            title: 'Đỉnh Ngọa Long – Hang Múa',
            meta: 'Ngắm toàn cảnh thung lũng Tam Cốc · Thời lượng 90 phút',
          },
          {
            time: '12:30',
            title: 'Nghỉ trưa & hoàn tất check-out lưu trú',
            meta: 'Thời lượng nghỉ 75 phút trước hành trình chiều về',
          },
          {
            time: '14:30',
            title: 'Khởi hành trở về Hà Nội',
            meta: 'Dự kiến về tới điểm xuất phát lúc 16:45 (trong khung 07:30–18:30)',
          },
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
      interests: ['culture', 'nature', 'food'],
      transport: {
        intercity: { preference: 'car', label: null },
        local: { preference: 'car', label: null },
      },
      constraints: {
        day_start: '07:30',
        day_end: '18:30',
        max_daily_travel_minutes: 240,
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
        theme: 'Bãi Bụt, Chùa Linh Ứng & Biển Mỹ Khê',
        stops: [
          {
            time: '08:00',
            title: 'Xuất phát từ quận Hải Châu qua cầu Rồng',
            meta: 'Di chuyển ven sông Hàn ra bán đảo (~15–25 phút)',
          },
          {
            time: '08:45',
            title: 'Chùa Linh Ứng – Bãi Bụt Sơn Trà',
            meta: 'Ngắm toàn cảnh vịnh Đà Nẵng · Thời lượng 90 phút',
          },
          {
            time: '11:30',
            title: 'Nghỉ trưa & thưởng thức hải sản Thọ Quang',
            meta: 'Nghỉ ngơi tránh nắng gắt · Thời lượng 90 phút',
          },
          {
            time: '15:30',
            title: 'Biển Mỹ Khê & nhận phòng ven biển',
            meta: 'Thư giãn buổi chiều · Thời lượng 120 phút',
          },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        theme: 'Đỉnh Bàn Cờ & Làng chài Mân Thái',
        stops: [
          {
            time: '07:30',
            title: 'Làng chài Mân Thái buổi sớm',
            meta: 'Trải nghiệm chợ cá sớm & cà phê ven biển · Thời lượng 75 phút',
          },
          {
            time: '09:15',
            title: 'Cung đường Bãi Bắc – Đỉnh Bàn Cờ',
            meta: 'Điểm ngắm toàn thành phố từ trên cao · Thời lượng 120 phút',
          },
          {
            time: '12:00',
            title: 'Đặc sản địa phương & trở về Hải Châu',
            meta: 'Kết thúc hành trình trước 15:30 đúng khung giờ an toàn',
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
        day_start: '07:30',
        day_end: '18:00',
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
        theme: 'Di chuyển miền Tây & Bến Ninh Kiều',
        stops: [
          {
            time: '08:00',
            title: 'Xuất phát từ TP. Hồ Chí Minh đi Cần Thơ',
            meta: 'Cao tốc Trung Lương – Mỹ Thuận (~180–230 phút · đệm 15 phút)',
          },
          {
            time: '12:15',
            title: 'Nhận phòng & ăn trưa tại trung tâm Ninh Kiều',
            meta: 'Thời lượng nghỉ ngơi phục hồi sức 90 phút',
          },
          {
            time: '15:00',
            title: 'Nhà cổ Bình Thủy & dạo bến Ninh Kiều chiều tối',
            meta: 'Tham quan kiến trúc cổ Nam Bộ · Thời lượng 120 phút',
          },
        ],
      },
      {
        dayNumber: 2,
        label: 'Ngày 2',
        theme: 'Chợ nổi Cái Răng & Vườn sinh thái',
        stops: [
          {
            time: '06:00',
            title: 'Tham quan Chợ nổi Cái Răng bằng thuyền',
            meta: 'Khung giờ cao điểm sáng sớm · Thời lượng 120 phút',
          },
          {
            time: '09:00',
            title: 'Vườn trái cây & lò hủ tiếu truyền thống',
            meta: 'Trải nghiệm ẩm thực & nghề truyền thống · Thời lượng 120 phút',
          },
          {
            time: '14:30',
            title: 'Thiền viện Trúc Lâm Phương Nam',
            meta: 'Không gian thanh tịnh buổi chiều · Thời lượng 90 phút',
          },
        ],
      },
      {
        dayNumber: 3,
        label: 'Ngày 3',
        theme: 'Cồn Sơn & Kết thúc hành trình',
        stops: [
          {
            time: '08:30',
            title: 'Khám phá Cồn Sơn sông Hậu',
            meta: 'Bè cá & trải nghiệm dân gian · Thời lượng 150 phút',
          },
          {
            time: '12:00',
            title: 'Nghỉ trưa & hoàn tất lịch trình tại Cần Thơ',
            meta: 'Đáp ứng đầy đủ khung giờ nghỉ & giới hạn di chuyển mỗi ngày',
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
        day_start: '07:30',
        day_end: '18:30',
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
