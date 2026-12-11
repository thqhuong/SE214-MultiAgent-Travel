import { ArrowDown, ArrowRight, CalendarDays, Compass, MapPin, UsersRound, Wallet } from 'lucide-react';
import sample from '../fixtures/response_complete_feasible_2d2p.json';
import '../styles/landing.css';

const formatMoney = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const steps = [
  { title: 'Nhập điều kiện chuyến đi', detail: 'Chọn điểm đi, điểm đến, số ngày, số người và ngân sách nhóm.' },
  { title: 'Xem lịch trình và dự toán', detail: 'Đọc lịch từng ngày, thời gian di chuyển, khoảng chi phí và nguồn tham khảo.' },
  { title: 'Điều chỉnh theo nhóm', detail: 'Đổi điều kiện, tính lại hoặc tải hồ sơ hành trình để cùng xem.' },
];

export function LandingPage() {
  const cost = sample.budget.total_range_vnd;

  return (
    <div className="route-landing">
      <a className="route-skip-link route-button" href="#noi-dung">Đến nội dung chính</a>
      <div className="route-announcement">
        <div className="route-wrap"><span>VietRoute · Đồ án SE214</span><span>{import.meta.env.MODE === 'fixture-preview' ? 'Preview · Dữ liệu mẫu' : 'Du lịch Việt Nam'}</span></div>
      </div>
      <header className="route-header">
        <div className="route-wrap route-header-inner">
          <a className="route-wordmark" href="/" aria-label="VietRoute — Trang chủ">
            VietRoute <Compass aria-hidden="true" size={21} />
          </a>
          <nav aria-label="Điều hướng chính">
            <a href="/" aria-current="page">Trang chủ</a>
            <a href="#lich-trinh-mau">Lịch trình mẫu</a>
            <a href="#cach-lap-lich">Cách lập lịch</a>
          </nav>
          <a className="route-header-action" href="/planner">Mở planner <ArrowRight aria-hidden="true" size={16} /></a>
        </div>
      </header>

      <main id="noi-dung" tabIndex={-1}>
        <section className="route-wrap route-hero" aria-labelledby="landing-title">
          <div className="route-hero-copy">
            <div className="route-hero-location"><Compass size={17} aria-hidden="true" /> Lập lịch du lịch Việt Nam</div>
            <h1 id="landing-title">Lên lịch cho <br /><em>chuyến đi</em> của bạn</h1>
            <p>Chọn nơi muốn đến, số ngày và ngân sách. VietRoute sắp xếp các điểm dừng, chặng di chuyển và dự toán cho cả nhóm.</p>
            <div className="route-hero-actions">
              <a className="route-button" href="/planner">Lập chuyến đi <ArrowRight size={19} aria-hidden="true" /></a>
              <a className="route-text-link" href="#lich-trinh-mau">Xem lịch trình mẫu <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <figure className="route-hero-media">
            <picture>
              <source srcSet="/images/ninh-binh-720.webp 720w, /images/ninh-binh-1200.webp 1200w" sizes="(max-width: 760px) 92vw, (max-width: 1440px) 48vw, 650px" type="image/webp" />
              <img src="/images/ninh_binh_hero.jpg" width="1376" height="768" fetchPriority="high" alt="Thuyền nhỏ đi giữa những dãy núi đá vôi và mặt nước ở Ninh Bình" />
            </picture>
            <figcaption><MapPin size={17} aria-hidden="true" /> Ninh Bình, Việt Nam</figcaption>
          </figure>
        </section>

        <nav className="route-wrap route-shortcuts" aria-label="Khám phá VietRoute">
          <a href="#lich-trinh-mau"><MapPin size={18} aria-hidden="true" /> Xem một chuyến mẫu <ArrowRight size={16} aria-hidden="true" /></a>
          <a href="#cach-lap-lich"><Compass size={18} aria-hidden="true" /> VietRoute lập lịch thế nào? <ArrowRight size={16} aria-hidden="true" /></a>
          <a href="/planner"><CalendarDays size={18} aria-hidden="true" /> Bắt đầu chuyến của bạn <ArrowRight size={16} aria-hidden="true" /></a>
        </nav>

        <section id="lich-trinh-mau" className="route-wrap route-example" aria-labelledby="example-title">
          <div className="route-example-summary">
            <span className="route-example-label">Dữ liệu mẫu</span>
            <h2 id="example-title">Hà Nội <span aria-hidden="true">→</span><span className="sr-only"> đến </span> <em>Ninh Bình</em></h2>
            <div className="route-example-meta">
              <span><CalendarDays size={17} aria-hidden="true" /> 2 ngày</span>
              <span><UsersRound size={17} aria-hidden="true" /> 2 người</span>
              <span><Wallet size={17} aria-hidden="true" /> {formatMoney.format(cost.lower)}{cost.upper !== cost.lower && ` – ${formatMoney.format(cost.upper)}`} dự toán</span>
            </div>
          </div>
          <ol className="route-example-days">
            {sample.days.map((day) => (
              <li key={day.day_number}>
                <span>Ngày {day.day_number}</span>
                <strong>{day.theme}</strong>
                <p>{day.stops.filter((stop) => stop.kind === 'poi').map((stop) => stop.name).join(' · ')}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="cach-lap-lich" className="route-wrap route-process" aria-labelledby="process-title">
          <h2 id="process-title">Từ ý định đến <em>lịch trình</em></h2>
          <ol>
            {steps.map(({ title, detail }) => (
              <li key={title}><h3>{title}</h3><p>{detail}</p></li>
            ))}
          </ol>
          <a className="route-button" href="/planner">Lập chuyến đi <ArrowRight size={19} aria-hidden="true" /></a>
        </section>
      </main>

      <footer className="route-footer">
        <div className="route-wrap">
          <a href="/" className="route-wordmark">VietRoute <Compass aria-hidden="true" size={18} /></a>
          <span>Đồ án Công nghệ phần mềm chuyên sâu · SE214</span>
        </div>
      </footer>
    </div>
  );
}
