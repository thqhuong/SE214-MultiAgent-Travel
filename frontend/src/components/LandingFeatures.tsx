import { ArrowRight, Check, Landmark, Palmtree, Trees, Wallet } from 'lucide-react';
import '../styles/landing-features.css';

// These are illustrations. Only the trip preview above them changes the planner input.
function Postcards() {
  return (
    <div className="feature-art postcards" aria-hidden="true">
      <figure>
        <img loading="lazy" src="/images/landing/da-nang-720.webp" alt="" />
        <figcaption><Palmtree size={15} />Thư giãn</figcaption>
      </figure>
      <figure>
        <img loading="lazy" src="/images/landing/ninh-binh-720.webp" alt="" />
        <figcaption><Trees size={15} />Thiên nhiên</figcaption>
      </figure>
      <figure>
        <img loading="lazy" src="/images/landing/hoa-lu-720.webp" alt="" />
        <figcaption><Landmark size={15} />Văn hóa</figcaption>
      </figure>
    </div>
  );
}

function RouteIllustration() {
  const route = 'M142 113L161 105Q177 98 198 93L250 81Q261 78 273 80L307 86L338 53L369 58L398 48';
  return (
    <div className="feature-art route-print" aria-hidden="true">
      <svg viewBox="0 0 540 212" fill="none" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="lanes" width="58" height="45" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <path d="M0 0H58V45H0Z" fill="#edece0" stroke="white" strokeWidth="4" />
            <path d="M21 0V45M21 22H58" stroke="white" strokeWidth="2.5" />
          </pattern>
        </defs>
        <path fill="url(#lanes)" d="M0 0H540V212H0z" />
        <path fill="#cde1c2" d="M0 22L64 0H217L180 74Q170 88 158 91L60 135L0 100ZM360 212L343 157L489 91L540 111V212Z" />
        <path d="M98 230Q244 182 223 117T354 -13" stroke="#b6ddda" strokeWidth="23" />
        <g stroke="white" strokeWidth="6">
          <path d="M-20 151L101 95Q137 76 193 109L313 164L563 51M84 231L205 6M111 -16L85 48L190 108L265 240M301 225L363 66L520 -10" />
          <path d="M-15 184L155 108Q173 100 199 93L250 81Q259 78 273 80L393 99L542 32M320 -10L260 80L292 155" />
        </g>
        <path d={route} stroke="white" strokeWidth="9" strokeLinecap="round" />
        <path d={route} stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="142" cy="113" r="8" fill="white" stroke="currentColor" strokeWidth="5" />
        <path d="M398 51C398 51 381 36 381 23a17 17 0 1 1 34 0C415 36 398 51 398 51Z"
          fill="currentColor" stroke="white" strokeWidth="2" />
        <circle cx="398" cy="23" r="6" fill="white" />
        <g fill="white">
          <rect x="100" y="128" width="84" height="26" rx="6" />
          <rect x="348" y="70" width="94" height="26" rx="6" />
        </g>
        <g fill="#18473e" fontSize="15" fontWeight="700" textAnchor="middle">
          <text x="142" y="146">Tràng An</text><text x="395" y="88">Hang Múa</text>
        </g>
      </svg>
    </div>
  );
}

function BudgetIllustration() {
  return (
    <div className="feature-art spending" aria-hidden="true">
      <div>
        <span><Wallet size={16} /> Dự toán mẫu · 2 người</span>
        <strong>2.460.000 ₫</strong>
        <div className="spending-bar"><i /><i /><i /><i /></div>
        <div className="spending-key">
          <span>Ăn uống</span><span>Lưu trú</span><span>Di chuyển</span><span>Vé</span>
        </div>
      </div>
    </div>
  );
}

function ChangeIllustration() {
  return (
    <div className="feature-art calendar-change" aria-hidden="true">
      <div><strong>2</strong>ngày</div>
      <ArrowRight size={32} strokeWidth={1.5} />
      <div><strong>3</strong>ngày<span><Check size={17} strokeWidth={3} /></span></div>
    </div>
  );
}

export default function LandingFeatures() {
  return (
    <section className="landing-features wrap" aria-labelledby="features-title">
      <h2 id="features-title">Từng chi tiết nhỏ.<br /><em>Một chuyến đi trọn vẹn.</em></h2>
      <div className="feature-grid">
        <article>
          <h3>Lịch trình theo sở thích</h3>
          <p>Chọn nhịp độ chuyến đi và những trải nghiệm bạn thích, từ khám phá thiên nhiên đến thưởng thức món địa phương.</p>
          <Postcards />
        </article>
        <article>
          <h3>Biết đường cho từng chặng</h3>
          <p>Theo dõi thứ tự các điểm dừng trên bản đồ và xem thời gian di chuyển dự kiến giữa hai nơi.</p>
          <RouteIllustration />
        </article>
        <article>
          <h3>Chủ động ngân sách</h3>
          <p>Xem từng khoản chi dự kiến của cả nhóm. Khoản nào còn thiếu giá, VietRoute sẽ ghi rõ để bạn kiểm tra.</p>
          <BudgetIllustration />
        </article>
        <article>
          <h3>Linh hoạt khi đổi ý</h3>
          <p>Muốn ở lại thêm một ngày hay rủ thêm bạn? Chỉnh thông tin chuyến đi và để VietRoute tính lại lịch.</p>
          <ChangeIllustration />
        </article>
      </div>
    </section>
  );
}
