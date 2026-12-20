import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, MapPin, Plus } from 'lucide-react';
import { VietRouteMark } from './Icons';
import LandingFeatures from './LandingFeatures';

const steps = [
  ['Kể về chuyến đi của bạn', 'Chọn điểm đi, điểm đến, thời gian và ngân sách. Thêm vài điều bạn thích để lịch trình hợp với cả nhóm.'],
  ['Để VietRoute sắp xếp', 'VietRoute gợi ý nơi dừng chân, sắp xếp các chặng theo giờ và đối chiếu dự toán với ngân sách của bạn.'],
  ['Điều chỉnh theo ý mình', 'Xem từng ngày trên bản đồ, kiểm tra các khoản chi và thay đổi kế hoạch khi cần.'],
];

function TravelGuide() {
  const guide = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = guide.current;
    if (!section || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.classList.add('in-view');
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="landing-guide wrap" id="guide" ref={guide} aria-labelledby="guide-title">
      <div>
        <h2 id="guide-title">Từ ý tưởng đến<br /><em>một chuyến đi.</em></h2>
        <ol>
          {steps.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}
        </ol>
      </div>
      <figure>
        <img src="/images/landing/hoa-lu-720.webp" alt="Cây cầu đá dẫn qua hồ sen đến cổng đền ở Hoa Lư"
          srcSet="/images/landing/hoa-lu-720.webp 720w, /images/landing/hoa-lu-1376.webp 1376w"
          sizes="(max-width: 800px) min(110vw, 690px), 940px" loading="lazy" />
        <figcaption><MapPin size={16} /> Hoa Lư, Ninh Bình</figcaption>
      </figure>
    </section>
  );
}

const questions = [
  ['Có thể đi đâu với VietRoute?',
    'Bạn có thể nhập địa danh bất kỳ tại Việt Nam. Số điểm tham quan và thông tin đường đi tùy vào dữ liệu từng nơi. VietRoute sẽ cho bạn biết khi thiếu thông tin.'],
  ['Tôi có thể đi bao nhiêu ngày?',
    'Bạn có thể lập lịch từ 1 đến 5 ngày cho 1 đến 10 người. Thời gian này gồm cả chặng đi và chặng về nếu bạn chọn khứ hồi.'],
  ['Ngân sách tính cho cả nhóm?',
    'Hãy nhập tổng số tiền cả nhóm dự định chi. Khi thiếu giá, VietRoute chỉ cộng các khoản đã biết và ghi rõ những khoản cần xác nhận.'],
  ['Chi phí và thời gian di chuyển có thể thay đổi không?',
    'Chi phí và thời gian là ước tính. Bạn có thể xem nguồn và giả định trong lịch trình. Trước khi đi, hãy kiểm tra lại giá vé, giờ mở cửa và giờ khởi hành với đơn vị cung cấp.'],
  ['Tôi có thể sửa lịch đã tạo không?',
    'Có. Bạn có thể đổi nhanh số ngày, số người, ngân sách hoặc sửa toàn bộ điều kiện rồi tính lại. Nếu lượt mới gặp lỗi, bạn vẫn xem được lịch cũ.'],
  ['Tôi có thể đặt vé và khách sạn trên VietRoute không?',
    'VietRoute giúp bạn lên lịch trình và dự trù chi phí. Bạn cần đặt vé và chỗ ở trực tiếp với đơn vị cung cấp dịch vụ.'],
];

function Question({ title, answer }: { title: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="landing-question">
      <h3>
        <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {title}<Plus size={21} />
        </button>
      </h3>
      <div id={id} aria-hidden={!open}><p>{answer}</p></div>
    </div>
  );
}

function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="wrap">
        <a className="wordmark" href="#content"><VietRouteMark />VietRoute</a>
        <a href="#sample">Lịch trình mẫu</a>
        <a href="#guide">Cách hoạt động</a>
        <a href="#faq">Hỏi đáp</a>
        <a href="#content">Về đầu trang <ArrowUp size={15} /></a>
        <details>
          <summary>Nguồn hình ảnh</summary>
          <p>Ảnh Ninh Bình và Hoa Lư từ VietRoute. Minh họa núi rừng và bình minh được tạo bằng AI.</p>
          <p>
            Ảnh từ Wikimedia Commons gồm <a href="https://commons.wikimedia.org/wiki/File:My_Khe_Beach_Danang_Coastline.jpg">biển Mỹ Khê</a>
            {' '}của Jpatokal và <a href="https://commons.wikimedia.org/wiki/File:Một_cảnh_chợ_nổi_Cái_Răng.jpg">chợ nổi Cái Răng</a>
            {' '}của Bùi Thụy Đào Nguyên. Hai ảnh đã được thu nhỏ, chuyển sang WebP và giữ giấy phép
            {' '}<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
          </p>
        </details>
      </div>
    </footer>
  );
}

export default function LandingDetails({ onStart }: { onStart: () => void }) {
  useEffect(() => {
    // The section may not exist yet when opening a direct fragment link.
    if (location.hash === '#guide' || location.hash === '#faq') {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  return (
    <>
      <LandingFeatures />
      <TravelGuide />
      <section className="landing-faq wrap" id="faq" aria-labelledby="faq-title">
        <h2 id="faq-title">Câu hỏi <em>thường gặp</em></h2>
        {questions.map(([title, answer]) => <Question key={title} title={title} answer={answer} />)}
      </section>
      <section className="landing-invite" aria-labelledby="invite-title">
        <h2 id="invite-title">Chuyến đi tiếp theo,<br /><em>mình đi đâu?</em></h2>
        <button className="landing-action" onClick={onStart}>
          Bắt đầu lên lịch trình <ArrowRight size={18} />
        </button>
      </section>
      <LandingFooter />
    </>
  );
}
