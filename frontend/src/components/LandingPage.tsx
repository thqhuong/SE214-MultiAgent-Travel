import { useState } from 'react';
import { ArrowRight, ChevronDown, MapPin, Plus, Users } from 'lucide-react';
import type { PlanRequest } from '../types/plan';
import { showcases } from '../fixtures/showcases';
import { VietRouteMark } from './Icons';

const questions = [
  ['Số ngày có tính cả thời gian đi và về?',
    'Có. Nếu chọn khứ hồi, chặng về nằm trong ngày cuối cùng. Bạn có thể đặt giờ bắt đầu và kết thúc từng ngày trong phần tùy chỉnh.'],
  ['Ngân sách là của một người hay cả nhóm?',
    'Hãy nhập tổng số tiền cả nhóm dự định chi. Khi thiếu giá, VietRoute chỉ cộng các khoản đã biết và ghi rõ những khoản cần xác nhận.'],
  ['Tôi có thể đổi lịch sau khi xem kết quả?',
    'Bạn có thể đổi nhanh số ngày, số người và ngân sách hoặc sửa toàn bộ điều kiện. Nếu lượt mới gặp lỗi, bạn vẫn xem và tải được lịch cũ.'],
  ['Giá và giờ di chuyển có được đảm bảo?',
    'Các con số là dự toán. Hãy mở mục nguồn và giả định để kiểm tra căn cứ, sau đó xác nhận giá vé, giờ mở cửa và giờ khởi hành với đơn vị cung cấp.'],
];

export function LandingPage({ onStart }: { onStart: (preset?: PlanRequest) => void }) {
  const [route, setRoute] = useState(0);
  const [day, setDay] = useState(0);
  const sample = showcases[route];
  const request = sample.presetRequest;
  return (
    <>
      <section className="scenic">
        <img src="/images/ninh_binh_hero.jpg" alt="" className="landscape" />
        <div className="wrap cover">
          <div className="invitation">
            <h1>Lên lịch đi chơi<br/><em>vừa túi tiền.</em></h1>
            <p>Chọn điểm đến ở Việt Nam. Xem từng chặng đi, giờ dừng chân và chi phí cho cả nhóm trong 1–5 ngày.</p>
            <button className="action" onClick={() => onStart()}>Lên lịch trình ngay <ArrowRight size={19}/></button>
          </div>
          <span className="place"><MapPin size={16}/> Ninh Bình, Việt Nam</span>
          <article id="sample" className="sample" aria-label="Lịch trình mẫu">
            <div className="sample-kicker">Lịch minh họa <span><Users size={16}/>{request.travelers} người · {request.days} ngày</span></div>
            <label className="sample-route">
              <select aria-label="Chọn tuyến mẫu" value={route} onChange={e => {
                setRoute(Number(e.target.value));
                setDay(0);
              }}>
                {showcases.map((s, i) => <option key={s.id} value={i}>{s.tabLabel}</option>)}
              </select>
              <ChevronDown size={20}/>
            </label>
            <div className="sample-tabs" role="group" aria-label="Ngày trong lịch mẫu">
              {sample.days.map((_, i) => <button key={i} aria-pressed={i === day}
                onClick={() => setDay(i)}>Ngày {i + 1}</button>)}
            </div>
            <ol className="sample-stops" aria-live="polite">
              {sample.days[day].map(([time, title]) => <li key={time}>
                <time>{time}</time><span>{title}</span>
              </li>)}
            </ol>
            <div className="cap">Ngân sách nhóm <strong>{request.budget_vnd.toLocaleString('vi-VN')} ₫</strong></div>
            <button className="action" onClick={() => onStart(request)}>Dùng lịch mẫu này <ArrowRight size={17}/></button>
          </article>
        </div>
      </section>

      <section className="wrap guide" id="guide">
        <img src="/images/hoa_lu_temple.jpg" alt="Đền ở cố đô Hoa Lư, Ninh Bình" loading="lazy"/>
        <div>
          <h2>Từ điểm đi đến <em>từng chặng.</em></h2>
          <ol>
            <li><h3>Chọn điều kiện chuyến đi</h3><p>Điền điểm đi, điểm đến, số ngày và ngân sách. Chọn riêng phương tiện liên tỉnh và tại điểm đến.</p></li>
            <li><h3>Xem lịch theo ngày</h3><p>Theo dõi điểm dừng trên bản đồ hoặc đọc theo giờ. Kiểm tra chặng nào còn thiếu thông tin.</p></li>
            <li><h3>Cân đối chi phí</h3><p>Đối chiếu dự toán với ngân sách, sửa điều kiện và tải lịch trình về dưới dạng JSON.</p></li>
          </ol>
          <button className="action" onClick={() => onStart()}>Tạo chuyến đi <ArrowRight size={17}/></button>
        </div>
      </section>
      <section className="wrap questions" id="faq">
        <h2>Hỏi đáp</h2>
        <div>{questions.map(([q, a]) => <details key={q}>
          <summary>{q}<Plus size={20}/></summary><p>{a}</p>
        </details>)}</div>
      </section>
      <footer className="wrap end"><VietRouteMark/> VietRoute <a href="#content">Về đầu trang ↑</a></footer>
    </>
  );
}
