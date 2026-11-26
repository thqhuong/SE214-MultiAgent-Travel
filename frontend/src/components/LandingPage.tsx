import React, { useState } from 'react';
import { PlanRequest } from '../types/plan';
import { Reveal } from './Reveal';
import {
  ActivityIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CaretDoubleRightIcon,
  CheckCircleIcon,
  ClockIcon,
  LayersIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparkleIcon,
  VietRouteMark,
  WalletIcon,
} from './Icons';

interface LandingPageProps {
  onStartPlanning: () => void;
  onUseSamplePreset: (preset: PlanRequest) => void;
}

interface SampleStop {
  time: string;
  title: string;
  meta: string;
  tag: string;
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
  routeTitle: string;
  subtitle: string;
  budgetCapText: string;
  estimatedRangeText: string;
  costLines: Array<{ label: string; value: string }>;
  citationTitle: string;
  citationExcerpt: string;
  citationSource: string;
  days: SampleDay[];
  presetRequest: PlanRequest;
}

const SAMPLE_SHOWCASES: SampleShowcase[] = [
  {
    id: 'hanoi-ninhbinh',
    tabLabel: 'Hà Nội → Ninh Bình',
    routeTitle: 'Hà Nội → Ninh Bình · 2 Ngày 1 Đêm',
    subtitle: '4 người · Khứ hồi ô tô · Di sản Tràng An & Cố đô Hoa Lư',
    budgetCapText: '6.000.000đ',
    estimatedRangeText: '4.860.000đ – 5.320.000đ',
    costLines: [
      { label: 'Di chuyển liên tỉnh & nội vùng (ô tô)', value: '1.350.000đ – 1.520.000đ' },
      { label: 'Lưu trú (2 phòng · 1 đêm)', value: '1.200.000đ – 1.400.000đ' },
      { label: 'Ẩm thực nhóm (4 người · 6 bữa)', value: '1.310.000đ – 1.400.000đ' },
      { label: 'Vé tham quan Tràng An & Hoa Lư', value: '1.000.000đ' },
    ],
    citationTitle: 'Cẩm nang Di sản Tràng An — Giờ mở bến & Tuyến đò',
    citationExcerpt:
      'Khu du lịch sinh thái Tràng An đón khách từ 07:00 đến 16:30 hằng ngày; mỗi tuyến đò kéo dài khoảng 2,5–3 giờ qua các hang xuyên thủy.',
    citationSource: 'Cẩm nang địa phương · CC BY-SA 4.0',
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
            tag: 'Khởi hành',
          },
          {
            time: '09:45',
            title: 'Quần thể danh thắng Tràng An',
            meta: 'Tuyến đò hang Sáng – hang Tối · Thời lượng 180 phút',
            tag: 'Tham quan',
          },
          {
            time: '13:00',
            title: 'Nghỉ trưa & thưởng thức đặc sản dê núi',
            meta: 'Khu vực Trường Yên · Thời lượng nghỉ 75 phút',
            tag: 'Ẩm thực',
          },
          {
            time: '14:45',
            title: 'Khu di tích lịch sử Cố đô Hoa Lư',
            meta: 'Đền vua Đinh – vua Lê · Thời lượng 90 phút',
            tag: 'Văn hóa',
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
            tag: 'Thiên nhiên',
          },
          {
            time: '10:30',
            title: 'Đỉnh Ngọa Long – Hang Múa',
            meta: 'Ngắm toàn cảnh thung lũng Tam Cốc · Thời lượng 90 phút',
            tag: 'Trải nghiệm',
          },
          {
            time: '12:30',
            title: 'Nghỉ trưa & hoàn tất check-out lưu trú',
            meta: 'Thời lượng nghỉ 75 phút trước hành trình chiều về',
            tag: 'Ẩm thực',
          },
          {
            time: '14:30',
            title: 'Khởi hành trở về Hà Nội',
            meta: 'Dự kiến về tới điểm xuất phát lúc 16:45 (trong khung 07:30–18:30)',
            tag: 'Kết thúc',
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
    routeTitle: 'Hải Châu → Sơn Trà (Đà Nẵng) · 2 Ngày 1 Đêm',
    subtitle: '2 người · Xe máy tự do · Bán đảo Sơn Trà & biển Mỹ Khê',
    budgetCapText: '4.500.000đ',
    estimatedRangeText: '2.950.000đ – 3.450.000đ',
    costLines: [
      { label: 'Thuê xe máy & nhiên liệu 2 ngày', value: '300.000đ – 380.000đ' },
      { label: 'Lưu trú (1 phòng · 1 đêm)', value: '950.000đ – 1.250.000đ' },
      { label: 'Ẩm thực hải sản & đặc sản (2 người)', value: '1.400.000đ – 1.520.000đ' },
      { label: 'Điểm tham quan & gửi xe', value: '300.000đ' },
    ],
    citationTitle: 'Hướng dẫn di chuyển bán đảo Sơn Trà an toàn',
    citationExcerpt:
      'Đoạn đường lên Đỉnh Bàn Cờ có độ dốc cao; ưu tiên xe số hoặc ô tô, tránh di chuyển sau 17:30 khi sương mù xuống.',
    citationSource: 'Cẩm nang Đà Nẵng · CC BY-SA 4.0',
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
            tag: 'Khởi hành',
          },
          {
            time: '08:45',
            title: 'Chùa Linh Ứng – Bãi Bụt Sơn Trà',
            meta: 'Ngắm toàn cảnh vịnh Đà Nẵng · Thời lượng 90 phút',
            tag: 'Văn hóa',
          },
          {
            time: '11:30',
            title: 'Nghỉ trưa & thưởng thức hải sản Thọ Quang',
            meta: 'Nghỉ ngơi tránh nắng gắt · Thời lượng 90 phút',
            tag: 'Ẩm thực',
          },
          {
            time: '15:30',
            title: 'Biển Mỹ Khê & nhận phòng ven biển',
            meta: 'Thư giãn buổi chiều · Thời lượng 120 phút',
            tag: 'Thư giãn',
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
            tag: 'Trải nghiệm',
          },
          {
            time: '09:15',
            title: 'Cung đường Bãi Bắc – Đỉnh Bàn Cờ',
            meta: 'Điểm ngắm toàn thành phố từ trên cao · Thời lượng 120 phút',
            tag: 'Thiên nhiên',
          },
          {
            time: '12:00',
            title: 'Đặc sản địa phương & trở về Hải Châu',
            meta: 'Kết thúc hành trình trước 15:30 đúng khung giờ an toàn',
            tag: 'Kết thúc',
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
    routeTitle: 'TP. Hồ Chí Minh → Cần Thơ · 3 Ngày 2 Đêm',
    subtitle: '4 người · Một chiều ô tô · Chợ nổi Cái Răng & miệt vườn sông Hậu',
    budgetCapText: '8.500.000đ',
    estimatedRangeText: '6.400.000đ – 7.250.000đ',
    costLines: [
      { label: 'Di chuyển liên tỉnh & nội vùng (ô tô)', value: '1.650.000đ – 1.950.000đ' },
      { label: 'Lưu trú (2 phòng · 2 đêm)', value: '2.400.000đ – 2.800.000đ' },
      { label: 'Ẩm thực miền Tây (4 người · 9 bữa)', value: '1.850.000đ – 2.000.000đ' },
      { label: 'Thuyền tham quan chợ nổi & vườn trái cây', value: '500.000đ' },
    ],
    citationTitle: 'Khung giờ hoạt động Chợ nổi Cái Răng',
    citationExcerpt:
      'Chợ nổi họp nhộn nhịp nhất từ 05:30 đến 08:30 sáng; nên xuất phát từ bến Ninh Kiều trước 06:00 để kịp giờ cao điểm.',
    citationSource: 'Cẩm nang Cần Thơ · CC BY-SA 4.0',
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
            tag: 'Khởi hành',
          },
          {
            time: '12:15',
            title: 'Nhận phòng & ăn trưa tại trung tâm Ninh Kiều',
            meta: 'Thời lượng nghỉ ngơi phục hồi sức 90 phút',
            tag: 'Ẩm thực',
          },
          {
            time: '15:00',
            title: 'Nhà cổ Bình Thủy & dạo bến Ninh Kiều chiều tối',
            meta: 'Tham quan kiến trúc cổ Nam Bộ · Thời lượng 120 phút',
            tag: 'Văn hóa',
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
            tag: 'Trải nghiệm',
          },
          {
            time: '09:00',
            title: 'Vườn trái cây & lò hủ tiếu truyền thống',
            meta: 'Trải nghiệm ẩm thực & nghề truyền thống · Thời lượng 120 phút',
            tag: 'Ẩm thực',
          },
          {
            time: '14:30',
            title: 'Thiền viện Trúc Lâm Phương Nam',
            meta: 'Không gian thanh tịnh buổi chiều · Thời lượng 90 phút',
            tag: 'Văn hóa',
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
            tag: 'Thiên nhiên',
          },
          {
            time: '12:00',
            title: 'Nghỉ trưa & hoàn tất lịch trình tại Cần Thơ',
            meta: 'Đáp ứng đầy đủ khung giờ nghỉ & giới hạn di chuyển mỗi ngày',
            tag: 'Kết thúc',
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

const FAQ_ITEMS = [
  {
    q: 'ViệtRoute hoạt động khác gì so với công cụ gợi ý lịch trình thông thường?',
    a: 'Thay vì chỉ liệt kê địa điểm bằng văn bản, hệ thống phối hợp bốn tác tử chuyên biệt (Địa điểm, Lịch trình, Ngân sách và Bộ kiểm định độc lập) để kiểm tra giờ mở cửa, thời lượng di chuyển giữa từng điểm và tính toán bảng kê chi phí theo đúng số người và số phòng.',
  },
  {
    q: 'Khi một địa điểm hoặc phương tiện chưa có bảng giá thì hệ thống xử lý thế nào?',
    a: 'Hệ thống áp dụng nguyên tắc minh bạch tuyệt đối: khoản nào thiếu giá niêm yết sẽ được gắn nhãn "Chưa có dữ liệu" và báo rõ khoản còn thiếu trong bảng kiểm định, không bao giờ tự động điền 0đ làm sai lệch ngân sách nhóm.',
  },
  {
    q: 'Nếu nhập tên địa danh trùng nhau giữa nhiều tỉnh thành thì sao?',
    a: 'Hệ thống không tự chọn bừa kết quả đầu tiên mà mở hộp thoại làm rõ địa danh (ví dụ phân biệt thành phố Hòa Bình, tỉnh Hòa Bình với huyện Hòa Bình, tỉnh Bạc Liêu) để bạn xác nhận trước khi xếp lịch.',
  },
  {
    q: 'Tôi có thể chỉnh sửa lại ngân sách hay số ngày sau khi đã có kết quả không?',
    a: 'Có. Màn hình kết quả tích hợp thanh "Tinh chỉnh nhanh" và ngăn kéo "Sửa toàn bộ điều kiện". Nếu lượt tính lại gặp sự cố mạng, toàn bộ lịch trình trước đó vẫn được giữ nguyên để bạn không mất dữ liệu.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartPlanning,
  onUseSamplePreset,
}) => {
  const [selectedShowcaseId, setSelectedShowcaseId] = useState<string>(SAMPLE_SHOWCASES[0].id);
  const [activeSimDay, setActiveSimDay] = useState<number>(1);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const showcase =
    SAMPLE_SHOWCASES.find((item) => item.id === selectedShowcaseId) || SAMPLE_SHOWCASES[0];
  const activeDayData =
    showcase.days.find((d) => d.dayNumber === activeSimDay) || showcase.days[0];

  const handleSelectShowcase = (id: string) => {
    setSelectedShowcaseId(id);
    setActiveSimDay(1);
  };

  const scrollToSample = () => {
    document.getElementById('sample-itinerary')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* 1. HERO SECTION (Figma 1420px Scenic Frame + 3 Floating Preview Windows) */}
      <section className="lp-hero-outer">
        <div className="lp-hero-frame">
          <img
            src="/images/ninh_binh_hero.jpg"
            alt="Cảnh quan danh thắng Việt Nam"
            className="lp-hero-bg-img"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="lp-hero-veil" aria-hidden="true" />

          <div className="lp-hero-center">
            <span className="vr-tag">
              <SparkleIcon size={15} style={{ color: 'var(--primary)' }} />
              <span>Nền tảng Lập lịch trình Du lịch Multi-Agent</span>
            </span>

            <h1 className="lp-hero-title">
              Hệ thống lịch trình thông minh <em>kiểm định từng chặng &amp; ngân sách</em>
            </h1>

            <p className="lp-hero-sub">
              Kết nối dữ liệu địa danh Việt Nam, tính toán cự ly di chuyển thực tế và dự toán chi phí minh bạch cho cả đoàn từ 1 đến 5 ngày chỉ trong một không gian thống nhất.
            </p>

            <div className="lp-hero-cta-row">
              <button type="button" className="btn-emerald" onClick={onStartPlanning}>
                <span>Lên lịch trình ngay</span>
                <ArrowRightIcon size={16} />
              </button>

              <button type="button" className="btn-mint-glass" onClick={scrollToSample}>
                <span>Xem lịch trình mẫu</span>
                <CaretDoubleRightIcon size={15} />
              </button>
            </div>
          </div>

          {/* 3-Card Floating Hero Dashboard Strip */}
          <div className="lp-hero-strip">
            {/* Left Card: Workflow Automation */}
            <div className="hw-window">
              <div className="hw-window__bar">
                <span>Điều phối Tác tử</span>
                <div className="hw-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <div className="hw-window__body dot-grid-bg">
                <div className="hw-node-row">
                  <span className="hw-node-circle" title="Địa danh">
                    <MapPinIcon size={15} />
                  </span>
                  <span className="hw-node-circle hw-node-circle--active" title="Điều phối trung tâm">
                    <VietRouteMark size={24} />
                  </span>
                  <span className="hw-node-circle" title="Thời gian">
                    <ClockIcon size={15} />
                  </span>
                  <span className="hw-node-circle" title="Ngân sách">
                    <WalletIcon size={15} />
                  </span>
                </div>

                <div style={{ background: '#FFFFFF', border: '1px solid var(--line)', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--ink-muted)' }}>
                    <span>Chu trình Multi-Agent</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 600 }}>4 nút đồng bộ</span>
                  </div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ height: '8px', width: '88%', borderRadius: '4px', background: 'var(--primary-soft)' }} />
                    <div style={{ height: '8px', width: '72%', borderRadius: '4px', background: '#EFEFEF' }} />
                    <div style={{ height: '8px', width: '94%', borderRadius: '4px', background: 'var(--primary-soft)' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Center Card: Intelligence Analytics */}
            <div className="hw-window">
              <div className="hw-window__bar">
                <span>Phân tích Hành trình</span>
                <div className="hw-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <div className="hw-window__body dot-grid-bg">
                <div className="hw-metric-grid">
                  <div className="hw-metric-card">
                    <div className="hw-metric-card__label">Kiểm định lịch trình</div>
                    <div className="hw-metric-card__val num">12 ràng buộc đạt</div>
                    <div style={{ marginTop: '10px', height: '8px', borderRadius: '99px', background: '#EFEFEF', overflow: 'hidden' }}>
                      <div style={{ width: '92%', height: '100%', background: 'linear-gradient(90deg, #00997A, #01C8A0)' }} />
                    </div>
                  </div>

                  <div className="hw-metric-card">
                    <div className="hw-metric-card__label">Hiệu suất lộ trình</div>
                    <div className="hw-metric-card__val num" style={{ color: 'var(--primary)' }}>+32% Tối ưu</div>
                    <div className="hw-metric-card__sub">Giảm thời gian di chuyển trống giữa các điểm</div>
                  </div>

                  <div className="hw-metric-card">
                    <div className="hw-metric-card__label">Đối soát tuyến &amp; giá</div>
                    <div className="hw-metric-card__val">Theo thời gian thực</div>
                    <div className="hw-metric-card__sub">Khóa thời lượng dừng &amp; buffer chuyển chặng</div>
                  </div>

                  <div className="hw-metric-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="hw-metric-card__label">Tỷ lệ khả thi</span>
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)' }}>98%</span>
                    </div>
                    <div className="hw-metric-card__val num">5.020.000đ / nhóm</div>
                    <svg viewBox="0 0 180 34" width="100%" height="28" style={{ marginTop: '6px' }} aria-hidden="true">
                      <path
                        d="M2 28 C 28 24, 45 14, 72 18 C 96 22, 118 8, 142 10 C 158 11, 170 5, 178 4"
                        fill="none"
                        stroke="#00997A"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Card: Agent Active */}
            <div className="hw-window">
              <div className="hw-window__bar">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <span>Tác tử sẵn sàng</span>
                  <span className="hw-status-dot" />
                </span>
                <div className="hw-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <div className="hw-window__body dot-grid-bg">
                <div className="hw-pill-stack">
                  <div className="hw-status-pill">
                    <CheckCircleIcon size={14} style={{ color: 'var(--primary)' }} />
                    <span>Đã định vị điểm đi &amp; đến</span>
                  </div>
                  <div className="hw-status-pill">
                    <CheckCircleIcon size={14} style={{ color: 'var(--primary)' }} />
                    <span>Đã đồng bộ giờ mở cửa</span>
                  </div>
                  <div className="hw-status-pill">
                    <SparkleIcon size={14} style={{ color: 'var(--primary)' }} />
                    <span>Đã gắn trích dẫn hướng dẫn</span>
                  </div>
                </div>

                <button type="button" className="hw-prompt-btn" onClick={onStartPlanning}>
                  <SparkleIcon size={15} style={{ color: 'var(--primary)' }} />
                  <span>Khởi tạo lịch trình chuyến đi...</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DESTINATION & CAPABILITY STRIP */}
      <section className="lp-strip-section vr-container">
        <Reveal>
          <p className="lp-strip-title">
            Thiết kế tối ưu cho <span>các tuyến du lịch trọng điểm</span> tại Việt Nam
          </p>
          <div className="lp-tile-row">
            {[
              'Hà Nội – Ninh Bình',
              'Đà Nẵng – Hội An',
              'Hải Châu – Sơn Trà',
              'TP.HCM – Cần Thơ',
              'Khứ hồi & Một chiều',
              '1–5 Ngày · 1–10 Khách',
            ].map((label) => (
              <div key={label} className="lp-tile">
                <MapPinIcon size={15} style={{ color: 'var(--primary)' }} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 3. ABOUT STATEMENT */}
      <section className="lp-about-section vr-container">
        <Reveal>
          <span className="vr-tag">Về hệ thống</span>
          <p className="lp-about-text">
            Chúng tôi thiết kế hệ thống Multi-Agent vượt qua giới hạn gợi ý chung chung —{' '}
            <span>
              tự động đối chiếu địa danh, sắp xếp lịch trình theo khung giờ hợp lệ và minh bạch từng khoản chi phí trước khi bạn lên đường.
            </span>
          </p>
        </Reveal>
      </section>

      {/* 4. FEATURE BENTO GRID (2 Top + 3 Bottom matching Figma #1:916) */}
      <section id="features" className="lp-section vr-container">
        <Reveal>
          <div className="lp-section-head">
            <span className="vr-tag">Tính năng cốt lõi</span>
            <h2 className="lp-h2">
              Hạ tầng lập lịch trình <span>đồng bộ &amp; có kiểm chứng</span>
            </h2>
          </div>
        </Reveal>

        <div className="bento-top-grid">
          <Reveal delayMs={40}>
            <article className="bento-card">
              <div className="bento-visual dot-grid-bg">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Độ khớp khung giờ ngày</div>
                    <div className="num" style={{ fontSize: '26px', fontWeight: 700, marginTop: '2px' }}>
                      100% Đạt chuẩn
                    </div>
                  </div>
                  <span className="badge badge-feasible">+12% Thời gian trải nghiệm</span>
                </div>
                <div className="bento-bars">
                  {[42, 58, 50, 72, 64, 92, 78, 86].map((h, idx) => (
                    <div
                      key={idx}
                      className={`bento-bar ${idx === 5 ? 'bento-bar--emerald' : ''}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3>Xếp lịch theo giờ mở cửa &amp; thời gian đệm</h3>
                <p>
                  Tự động tính thời gian di chuyển giữa từng điểm dừng kèm thời lượng nghỉ ngơi và đệm chuyển chặng, tránh dồn ép lịch trình quá tải.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal delayMs={100}>
            <article className="bento-card">
              <div className="bento-visual dot-grid-bg">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Dự toán ngân sách nhóm</div>
                    <div className="num" style={{ fontSize: '26px', fontWeight: 700, marginTop: '2px' }}>
                      5.020.000đ
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '5px 10px',
                      borderRadius: '4px',
                      background: 'var(--primary)',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    Trong hạn mức 6M
                  </span>
                </div>
                <div className="bento-bars">
                  {[48, 36, 62, 54, 70, 88, 60, 44].map((h, idx) => (
                    <div
                      key={idx}
                      className={`bento-bar ${idx === 5 ? 'bento-bar--emerald' : ''}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3>Bảng kê chi phí rõ ràng, không tự điền 0đ</h3>
                <p>
                  Tách bạch tiền di chuyển, số đêm phòng theo nhóm, số bữa ăn và vé tham quan. Khoản thiếu báo giá được ghi chú minh bạch thay vì làm tròn bằng 0.
                </p>
              </div>
            </article>
          </Reveal>
        </div>

        <div className="bento-bot-grid">
          <Reveal delayMs={60}>
            <article className="bento-card">
              <div className="bento-visual dot-grid-bg" style={{ justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="hw-node-circle">HN</span>
                  <span className="hw-node-circle hw-node-circle--active">
                    <MapPinIcon size={18} />
                  </span>
                  <span className="hw-node-circle">NB</span>
                </div>
                <span className="badge badge-feasible">Xác thực tỉnh / thành phố</span>
              </div>
              <div>
                <h3>Làm rõ địa danh trùng tên</h3>
                <p>Phát hiện tên địa điểm mơ hồ và mời người dùng chọn đúng tỉnh/huyện trước khi lập tuyến.</p>
              </div>
            </article>
          </Reveal>

          <Reveal delayMs={120}>
            <article className="bento-card">
              <div className="bento-visual dot-grid-bg" style={{ gap: '8px', justifyContent: 'center' }}>
                <div style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--line)', background: '#FFFFFF', fontSize: '12.5px', fontWeight: 600 }}>
                  Tuyến đường &amp; Địa điểm · Đã đồng bộ
                </div>
                <div style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--line)', background: '#FFFFFF', fontSize: '12.5px', fontWeight: 600 }}>
                  Kho tri thức SQLite FTS5 · Sẵn sàng
                </div>
              </div>
              <div>
                <h3>Hợp nhất dữ liệu &amp; trích dẫn</h3>
                <p>Gắn kèm đoạn trích hướng dẫn du lịch có nguồn gốc và giấy phép rõ ràng cho từng điểm đến.</p>
              </div>
            </article>
          </Reveal>

          <Reveal delayMs={180}>
            <article className="bento-card">
              <div className="bento-visual dot-grid-bg" style={{ gap: '8px', justifyContent: 'center' }}>
                <div style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--line)', background: '#FFFFFF', fontSize: '12.5px', color: 'var(--ink-muted)' }}>
                  Kiểm tra khung giờ &amp; ngân sách...
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--primary)', background: 'var(--primary-tint)', fontSize: '13px', fontWeight: 600, color: 'var(--primary-hover)' }}>
                  ✓ PlanValidator: Đạt chuẩn khả thi
                </div>
              </div>
              <div>
                <h3>Tự động kiểm định &amp; sửa lịch</h3>
                <p>Bộ kiểm định độc lập rà soát vi phạm và kích hoạt tối đa 2 vòng tinh chỉnh tự động.</p>
              </div>
            </article>
          </Reveal>
        </div>
      </section>

      {/* 5. INTERACTIVE SAMPLE ITINERARY SIMULATION */}
      <section id="sample-itinerary" className="lp-section vr-container">
        <div className="sim-layout">
          <Reveal className="sim-left-panel">
            <div>
              <span className="vr-tag">Mô phỏng lịch trình mẫu</span>
              <h2 className="lp-h2" style={{ marginTop: '16px' }}>
                Xem trước hồ sơ hành trình <span>trực quan &amp; đầy đủ</span>
              </h2>
              <p className="lp-lead">
                Chuyển đổi giữa các tuyến mẫu để xem cách hệ thống tổ chức từng điểm dừng theo giờ, tính cự ly chặng đi và phân bổ ngân sách nhóm.
              </p>
            </div>

            <div className="sim-trust-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '15px' }}>
                <ShieldCheckIcon size={18} style={{ color: 'var(--primary)' }} />
                <span>Kiểm chứng 100% ràng buộc trước khi xuất bản</span>
              </div>
              <p style={{ fontSize: '13.5px', color: 'var(--ink-muted)' }}>
                Bạn có thể bấm &ldquo;Dùng mẫu hành trình này&rdquo; để điền nhanh toàn bộ thông số vào màn hình tạo lịch trình thật.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={90}>
            <div className="sim-tabs" role="tablist" aria-label="Chọn tuyến mô phỏng mẫu">
              {SAMPLE_SHOWCASES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={item.id === showcase.id}
                  className={`sim-tab ${item.id === showcase.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectShowcase(item.id)}
                >
                  {item.tabLabel}
                </button>
              ))}
            </div>

            <div className="sim-card">
              <div className="sim-card__head">
                <div>
                  <h3 style={{ fontSize: '21px', fontWeight: 600 }}>{showcase.routeTitle}</h3>
                  <p style={{ fontSize: '13.5px', color: 'var(--ink-muted)', marginTop: '3px' }}>
                    {showcase.subtitle}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge badge-feasible">Khả thi · Trong ngân sách</span>
                  <div className="sim-price-val money" style={{ marginTop: '6px' }}>
                    {showcase.estimatedRangeText}
                  </div>
                </div>
              </div>

              <div className="sim-day-row">
                {showcase.days.map((day) => (
                  <button
                    key={day.dayNumber}
                    type="button"
                    className={`day-tab ${activeDayData.dayNumber === day.dayNumber ? 'is-active' : ''}`}
                    onClick={() => setActiveSimDay(day.dayNumber)}
                  >
                    {day.label} &middot; {day.theme}
                  </button>
                ))}
              </div>

              <div className="sim-body-grid">
                <div className="sim-stops">
                  {activeDayData.stops.map((stop) => (
                    <div key={`${activeDayData.dayNumber}-${stop.time}`} className="sim-stop">
                      <div className="sim-stop__time">{stop.time}</div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' }}>
                          <strong style={{ fontSize: '14px' }}>{stop.title}</strong>
                          <span className="tag tag--visit">{stop.tag}</span>
                        </div>
                        <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginTop: '3px' }}>{stop.meta}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="sim-ledger">
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)' }}>
                      Dự toán nhóm (Trần {showcase.budgetCapText})
                    </div>
                    <div style={{ marginTop: '10px' }}>
                      {showcase.costLines.map((line) => (
                        <div key={line.label} className="sim-ledger-row">
                          <span style={{ color: 'var(--ink-2)' }}>{line.label}</span>
                          <strong className="money" style={{ whiteSpace: 'nowrap' }}>{line.value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ padding: '12px', background: '#FFFFFF', border: '1px solid var(--line)', borderRadius: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: 'var(--primary)' }}>
                      <BookOpenIcon size={14} />
                      <span>{showcase.citationTitle}</span>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--ink-2)', marginTop: '5px', lineHeight: 1.5 }}>
                      &ldquo;{showcase.citationExcerpt}&rdquo;
                    </p>
                    <div style={{ fontSize: '11px', color: 'var(--ink-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                      {showcase.citationSource}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      type="button"
                      className="btn-emerald"
                      style={{ width: '100%' }}
                      onClick={() => onUseSamplePreset(showcase.presetRequest)}
                    >
                      <span>Dùng mẫu hành trình này</span>
                      <ArrowRightIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ width: '100%' }}
                      onClick={onStartPlanning}
                    >
                      Tự thiết kế từ đầu
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. HOW IT WORKS BAND (#FAFAFA matching Figma #1:402) */}
      <section id="how-it-works" className="lp-band">
        <div className="vr-container">
          <Reveal>
            <div className="lp-section-head">
              <span className="vr-tag">Quy trình vận hành</span>
              <h2 className="lp-h2">
                Từ yêu cầu chuyến đi đến <span>lịch trình được kiểm chứng</span>
              </h2>
              <p className="lp-lead">
                Thiết lập một lần các tiêu chí cơ bản; hệ thống Multi-Agent sẽ đối chiếu dữ liệu, kiểm tra ràng buộc và xuất hồ sơ hoàn chỉnh.
              </p>
            </div>
          </Reveal>

          <div className="hiw-grid">
            <Reveal delayMs={40}>
              <article className="hiw-card">
                <span className="hiw-num hiw-num--active num">1</span>
                <span className="hiw-icon hiw-icon--active">
                  <MapPinIcon size={18} />
                </span>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Nhập điểm đi, đến &amp; ngân sách</h3>
                  <p style={{ marginTop: '8px', fontSize: '14.5px', color: 'var(--ink-muted)' }}>
                    Chọn địa điểm tại Việt Nam, số ngày (1–5), số khách (1–10), phương tiện và mức ngân sách dự kiến cho cả nhóm.
                  </p>
                </div>
              </article>
            </Reveal>

            <Reveal delayMs={110}>
              <article className="hiw-card">
                <span className="hiw-num num">2</span>
                <span className="hiw-icon">
                  <LayersIcon size={18} />
                </span>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Điều phối 4 tác tử chuyên biệt</h3>
                  <p style={{ marginTop: '8px', fontSize: '14.5px', color: 'var(--ink-muted)' }}>
                    Coordinator, POI, Planning và Budget Agent phối hợp xếp lịch theo khung giờ hợp lệ và kiểm định lại bằng PlanValidator.
                  </p>
                </div>
              </article>
            </Reveal>

            <Reveal delayMs={180}>
              <article className="hiw-card">
                <span className="hiw-num num">3</span>
                <span className="hiw-icon">
                  <ActivityIcon size={18} />
                </span>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Tinh chỉnh nhanh &amp; xuất hồ sơ</h3>
                  <p style={{ marginTop: '8px', fontSize: '14.5px', color: 'var(--ink-muted)' }}>
                    Điều chỉnh ngân sách hoặc số ngày ngay trên trang kết quả, xem trích dẫn cẩm nang và tải về hồ sơ JSON bất kỳ lúc nào.
                  </p>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 7. INTEGRATIONS & CITATION ECOSYSTEM (Figma #1:326) */}
      <section id="integrations" className="lp-section vr-container">
        <Reveal>
          <div className="lp-section-head lp-section-head--center">
            <span className="vr-tag">Kiến trúc dữ liệu</span>
            <h2 className="lp-h2">
              Kết nối liền mạch với <span>hệ sinh thái du lịch</span>
            </h2>
            <p className="lp-lead">
              Mọi gợi ý điểm dừng, tuyến đường và chi phí đều gắn với nguồn tham chiếu cụ thể để bạn dễ dàng kiểm chứng.
            </p>
          </div>
        </Reveal>

        <div className="eco-grid">
          <Reveal>
            <h3 style={{ fontSize: '28px', fontWeight: 600, lineHeight: 1.28 }}>
              Mọi dữ liệu đều có căn cứ. Không đoán mò.
            </h3>
            <p style={{ marginTop: '14px', fontSize: '15px', color: 'var(--ink-muted)' }}>
              Hợp nhất định vị địa danh, ma trận thời gian di chuyển, quy ước chi phí và tìm kiếm toàn văn SQLite FTS5 vào một luồng xử lý nhất quán.
            </p>

            <div style={{ marginTop: '36px', display: 'flex', gap: '36px' }}>
              <div>
                <div className="num" style={{ fontSize: '36px', fontWeight: 600 }}>4 Tác tử</div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-muted)' }}>Phối hợp qua LangGraph</div>
              </div>
              <div>
                <div className="num" style={{ fontSize: '36px', fontWeight: 600 }}>100%</div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-muted)' }}>Báo rõ khoản thiếu giá</div>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="eco-center-card">
              <img
                src="/images/hoa_lu_temple.jpg"
                alt="Di sản văn hóa Việt Nam"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div className="eco-spine" aria-hidden="true" />
              <div className="eco-node" title="Định vị địa danh">
                <MapPinIcon size={22} />
              </div>
              <div className="eco-node" title="Xếp lịch khung giờ">
                <ClockIcon size={22} />
              </div>
              <div className="eco-node" title="Bảng kê ngân sách">
                <WalletIcon size={22} />
              </div>
              <div className="eco-node" title="Trích dẫn hướng dẫn">
                <BookOpenIcon size={22} />
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={140}>
            <div className="eco-check-list">
              <div className="eco-check-item">
                <CheckCircleIcon size={20} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ fontSize: '17px', fontWeight: 600 }}>Ngữ cảnh đồng nhất mọi chặng</h4>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Liên kết chặt chẽ phương tiện liên tỉnh với phương tiện nội vùng tại điểm đến.
                  </p>
                </div>
              </div>

              <div className="eco-check-item">
                <CheckCircleIcon size={20} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ fontSize: '17px', fontWeight: 600 }}>Tín hiệu kiểm định rõ ràng</h4>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Tách biệt rạch ròi trạng thái đầy đủ dữ liệu với tính khả thi của ngân sách và thời gian.
                  </p>
                </div>
              </div>

              <div className="eco-check-item">
                <CheckCircleIcon size={20} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ fontSize: '17px', fontWeight: 600 }}>Bảo toàn kết quả khi tinh chỉnh</h4>
                  <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    Giữ nguyên phương án hợp lệ cũ nếu lượt tính lại gặp sự cố đường truyền.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. FAQ ACCORDION (Figma #1:2598) */}
      <section id="faq" className="lp-section vr-container">
        <div className="faq-grid">
          <Reveal>
            <span className="vr-tag">Giải đáp</span>
            <h2 className="lp-h2" style={{ marginTop: '14px' }}>
              Câu hỏi thường gặp
            </h2>
            <p className="lp-lead">
              Những nguyên tắc cốt lõi giúp lịch trình luôn thực tế, rõ ràng và dễ kiểm soát.
            </p>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="faq-list">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <MinusIcon size={17} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      ) : (
                        <PlusIcon size={17} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
                      )}
                    </button>
                    {isOpen && <div className="faq-answer">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. FINAL CTA BANNER & SCENIC DARK EMERALD FOOTER (Figma #1:187 & #1:112) */}
      <section style={{ padding: '32px 24px 0' }}>
        <div className="vr-container">
          <Reveal>
            <div className="lp-cta-box">
              <h2 className="lp-h2" style={{ marginTop: 0 }}>
                Sẵn sàng dựng lịch trình cho chuyến đi sắp tới?
              </h2>
              <p className="lp-lead" style={{ maxWidth: '580px', margin: '12px auto 0' }}>
                Thiết lập điểm xuất phát, điểm đến, số ngày và ngân sách để nhận ngay lịch trình hoàn chỉnh từng giờ.
              </p>

              <div style={{ marginTop: '26px', display: 'flex', justifyContent: 'center' }}>
                <button type="button" className="btn-emerald" onClick={onStartPlanning}>
                  <span>Lên lịch trình ngay</span>
                  <ArrowRightIcon size={16} />
                </button>
              </div>

              <div className="lp-cta-trust">
                <span>
                  <CheckCircleIcon size={15} style={{ color: 'var(--primary)' }} />
                  Kiểm định khung giờ mở cửa
                </span>
                <span>
                  <CheckCircleIcon size={15} style={{ color: 'var(--primary)' }} />
                  Dự toán ngân sách cả nhóm
                </span>
                <span>
                  <CheckCircleIcon size={15} style={{ color: 'var(--primary)' }} />
                  Xuất hồ sơ JSON đầy đủ
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="vr-footer">
        <img
          src="/images/ninh_binh_hero.jpg"
          alt=""
          className="vr-footer__bg"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
        <div className="vr-footer__scrim" aria-hidden="true" />

        <div className="vr-footer__inner">
          <div className="vr-footer__cols">
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '20px', fontWeight: 700 }}>
                <VietRouteMark size={28} />
                <span>ViệtRoute</span>
              </div>
              <p style={{ marginTop: '14px', fontSize: '14px', color: 'rgba(255,255,255,0.72)', maxWidth: '300px', lineHeight: 1.6 }}>
                Nền tảng lập kế hoạch du lịch Việt Nam ứng dụng kiến trúc Multi-Agent và kiểm định ràng buộc độc lập.
              </p>
            </div>

            <div>
              <div className="vr-footer__heading">Nền tảng</div>
              <ul className="vr-footer__list">
                <li>
                  <button type="button" className="vr-footer__link" onClick={onStartPlanning}>
                    Lập lịch trình
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="vr-footer__link"
                    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Tính năng cốt lõi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="vr-footer__link"
                    onClick={() => document.getElementById('sample-itinerary')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Lịch trình mẫu
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="vr-footer__heading">Kiến trúc</div>
              <ul className="vr-footer__list">
                <li>
                  <button
                    type="button"
                    className="vr-footer__link"
                    onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Quy trình 4 tác tử
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="vr-footer__link"
                    onClick={() => document.getElementById('integrations')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Tích hợp &amp; Trích dẫn
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="vr-footer__link"
                    onClick={() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Câu hỏi thường gặp
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="vr-footer__heading">Phạm vi hỗ trợ</div>
              <ul className="vr-footer__list">
                <li>Địa danh Việt Nam (1–5 ngày)</li>
                <li>Nhóm 1–10 người</li>
                <li>Khứ hồi &amp; Một chiều</li>
              </ul>
            </div>
          </div>

          <div className="vr-footer__wordmark" aria-hidden="true">
            ViệtRoute
          </div>

          <div className="vr-footer__bottom">
            <span>&copy; 2026 ViệtRoute &middot; SE214 Multi-Agent Travel Planner</span>
            <span>Minh bạch chi phí &middot; Kiểm định thời gian thực</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
