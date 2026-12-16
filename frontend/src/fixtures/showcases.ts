import type { PlanRequest } from '../types/plan';
import { constraints, cost_preferences } from './request_round_trip.json';

type Stop = [time: string, title: string];
type Sample = {
  id: string;
  tabLabel: string;
  theme: string;
  days: Stop[][];
  presetRequest: PlanRequest;
};

function sample(
  id: string, tabLabel: string, theme: string,
  request: Pick<PlanRequest, 'origin' | 'destination' | 'travelers' | 'budget_vnd' | 'interests'>,
  days: Stop[][],
): Sample {
  return {
    id, tabLabel, theme, days,
    presetRequest: {
      ...request, days: days.length, trip_type: 'round_trip',
      transport: {
        intercity: { preference: 'car', label: null },
        local: { preference: 'car', label: null },
      },
      constraints: { ...constraints }, cost_preferences: { ...cost_preferences },
      price_assumptions: null, start_date: null,
    },
  };
}

// Illustrative daily highlights. Both entry points submit only the trip criteria.
export const showcases = [
  sample('hanoi-ninhbinh', 'Hà Nội → Ninh Bình', 'Di sản và sông nước', {
    origin: { query: 'Hà Nội', province: 'Hà Nội' },
    destination: { query: 'Ninh Bình', province: 'Ninh Bình' },
    travelers: 4, budget_vnd: 11_000_000, interests: ['culture', 'food', 'nature'],
  }, [
    [
      ['07:00', 'Xuất phát từ trung tâm Hà Nội'],
      ['08:50', 'Đi thuyền qua các hang ở Tràng An'],
      ['11:30', 'Ăn trưa với đặc sản dê núi'],
      ['14:00', 'Hang Múa – Đỉnh Ngọa Long'],
      ['17:30', 'Ăn tối ở trung tâm Ninh Bình'],
      ['18:50', 'Dạo Phố cổ Hoa Lư bên hồ Kỳ Lân'],
      ['20:20', 'Về nơi lưu trú'],
    ],
    [
      ['07:30', 'Ăn sáng với miến lươn'],
      ['08:30', 'Khu di tích lịch sử Cố đô Hoa Lư'],
      ['11:30', 'Ăn trưa và nghỉ chân'],
      ['14:00', 'Tham quan quần thể chùa Bái Đính'],
      ['17:30', 'Ăn tối và thử cơm cháy Ninh Bình'],
      ['19:30', 'Cà phê ven hồ Kỳ Lân'],
    ],
    [
      ['07:30', 'Ăn sáng và trả phòng'],
      ['08:30', 'Ngắm đồng lúa từ thuyền ở Tam Cốc'],
      ['10:45', 'Thăm chùa Bích Động'],
      ['12:30', 'Ăn trưa và mua đặc sản làm quà'],
      ['14:30', 'Khởi hành về Hà Nội'],
      ['16:30', 'Kết thúc hành trình tại Hà Nội'],
    ],
  ]),
  sample('hoian-danang', 'Hội An → Đà Nẵng', 'Biển và bán đảo', {
    origin: { query: 'Hội An', province: 'Quảng Nam' },
    destination: { query: 'Đà Nẵng', province: 'Đà Nẵng' },
    travelers: 2, budget_vnd: 9_000_000, interests: ['nature', 'relaxation', 'food'],
  }, [
    [
      ['07:00', 'Từ Hội An đi Đà Nẵng'],
      ['08:45', 'Chùa Linh Ứng – Bãi Bụt Sơn Trà'],
      ['10:30', 'Ngắm vịnh Đà Nẵng từ đường ven biển'],
      ['12:00', 'Ăn hải sản ở Thọ Quang'],
      ['15:30', 'Nhận phòng và đi dạo biển Mỹ Khê'],
      ['18:30', 'Ăn tối với mì Quảng'],
    ],
    [
      ['07:00', 'Ghé làng chài Mân Thái'],
      ['09:00', 'Dạo bờ biển Phạm Văn Đồng'],
      ['11:30', 'Ăn bánh tráng cuốn thịt heo'],
      ['15:30', 'Cà phê và nghỉ ngơi bên biển'],
      ['17:00', 'Công viên Biển Đông'],
      ['19:00', 'Thưởng thức ẩm thực chợ đêm Sơn Trà'],
    ],
    [
      ['07:30', 'Ăn sáng bên sông Hàn'],
      ['09:00', 'Thăm Bảo tàng Đà Nẵng'],
      ['11:30', 'Thử bún chả cá và nghỉ trưa'],
      ['14:00', 'Bảo tàng Điêu khắc Chăm'],
      ['17:00', 'Chụp ảnh tại cầu Tình Yêu'],
      ['19:00', 'Ăn tối và ngắm cầu Rồng lên đèn'],
    ],
    [
      ['07:00', 'Ăn sáng và trả phòng'],
      ['08:30', 'Tham quan danh thắng Ngũ Hành Sơn'],
      ['11:00', 'Làng đá mỹ nghệ Non Nước'],
      ['12:30', 'Ăn trưa với bánh xèo'],
      ['15:00', 'Khởi hành về Hội An'],
      ['16:00', 'Kết thúc chuyến đi ở Hội An'],
    ],
  ]),
  sample('hcm-cantho', 'TP.HCM → Cần Thơ', 'Miệt vườn và chợ nổi', {
    origin: { query: 'Thành phố Hồ Chí Minh', province: 'Thành phố Hồ Chí Minh' },
    destination: { query: 'Cần Thơ', province: 'Cần Thơ' },
    travelers: 4, budget_vnd: 19_000_000, interests: ['family', 'food', 'culture', 'nature'],
  }, [
    [
      ['07:00', 'Xuất phát từ TP.HCM đi Cần Thơ'],
      ['11:00', 'Ăn trưa tại trung tâm Ninh Kiều'],
      ['14:00', 'Nhận phòng và nghỉ ngơi'],
      ['16:00', 'Ghé chùa Ông và dạo bến Ninh Kiều'],
      ['18:00', 'Thử lẩu mắm miền Tây'],
      ['19:30', 'Đi bộ trên cầu Tình Yêu'],
    ],
    [
      ['07:00', 'Đi thuyền tham quan chợ nổi Cái Răng'],
      ['09:15', 'Xem cách làm hủ tiếu truyền thống'],
      ['11:30', 'Ăn trưa và nghỉ chân'],
      ['14:30', 'Thiền viện Trúc Lâm Phương Nam'],
      ['17:30', 'Ăn bánh xèo miền Tây'],
      ['19:30', 'Cà phê bên bờ sông Hậu'],
    ],
    [
      ['07:30', 'Khởi hành đến bến đò Cô Bắc'],
      ['09:00', 'Thăm bè cá và vườn trái cây Cồn Sơn'],
      ['11:30', 'Ăn trưa tại nhà vườn'],
      ['14:00', 'Thử làm bánh dân gian Nam Bộ'],
      ['16:30', 'Về đất liền và nghỉ ngơi'],
      ['18:30', 'Khám phá chợ đêm Ninh Kiều'],
    ],
    [
      ['07:30', 'Ăn sáng với bánh cống'],
      ['09:00', 'Khám phá làng du lịch Mỹ Khánh'],
      ['11:30', 'Ăn trưa và nghỉ trong vườn'],
      ['14:30', 'Dạo vườn ca cao ở Phong Điền'],
      ['17:30', 'Về trung tâm ăn tối'],
      ['19:30', 'Ngắm sông từ công viên Bến Ninh Kiều'],
    ],
    [
      ['07:30', 'Ăn sáng và trả phòng'],
      ['09:00', 'Thăm nhà cổ Bình Thủy'],
      ['10:30', 'Ghé đình Bình Thủy'],
      ['12:00', 'Ăn trưa và mua đặc sản'],
      ['14:00', 'Khởi hành về TP.HCM'],
      ['18:00', 'Kết thúc chuyến đi tại TP.HCM'],
    ],
  ]),
];
