import { lazy, Suspense, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown,
  ChevronLeft, ChevronRight, Compass, MapPin, Route, Users,
} from 'lucide-react';
import type { PlanRequest } from '../types/plan';
import { showcases } from '../fixtures/showcases';
import { photos } from '../utils/tripPhotos';
import '../styles/landing.css';

const LandingDetails = lazy(() => import('./LandingDetails'));

type LandingProps = { onStart: (preset?: PlanRequest) => void };

function TripPreview({ onStart }: LandingProps) {
  const [route, setRoute] = useState(0);
  const [day, setDay] = useState(0);
  const sample = showcases[route];
  const request = sample.presetRequest;
  const photo = photos[sample.id];
  const src = '/images/landing/' + photo.file;

  function changeRoute(index: number) {
    setRoute((index + showcases.length) % showcases.length);
    setDay(0);
  }

  return (
    <article id="sample" className="sample" aria-label="Lịch trình mẫu">
      <div className="sample-photo">
        <img key={src} src={src + '-720.webp'} alt={photo.alt}
          srcSet={src + '-720.webp 720w, ' + src + '-' + photo.width + '.webp ' + photo.width + 'w'}
          sizes="(max-width: 800px) min(135vw, 640px), 990px" />
        <div className="sample-caption">
          <div aria-live="polite" aria-atomic="true">
            <span><MapPin size={16} />{request.destination.query}, Việt Nam</span>
            <em>{sample.theme}</em>
          </div>
          <div className="sample-arrows">
            <button aria-label="Tuyến mẫu trước" onClick={() => changeRoute(route - 1)}><ChevronLeft /></button>
            <button aria-label="Tuyến mẫu tiếp theo" onClick={() => changeRoute(route + 1)}><ChevronRight /></button>
          </div>
        </div>
      </div>
      <div className="sample-plan">
        <div className="sample-meta">
          <span><Route size={17} />Lịch trình mẫu</span>
          <span><CalendarDays size={16} />{request.days} ngày</span>
          <span><Users size={16} />{request.travelers} người</span>
        </div>
        <label className="sample-route">
          <select aria-label="Chọn tuyến mẫu" value={route} onChange={e => changeRoute(Number(e.target.value))}>
            {showcases.map((item, index) => <option key={item.id} value={index}>{item.tabLabel}</option>)}
          </select>
          <ChevronDown size={20} />
        </label>
        <div className="sample-tabs" role="group" aria-label="Ngày trong lịch mẫu">
          {sample.days.map((_, index) => (
            <button key={index} aria-pressed={index === day} onClick={() => setDay(index)}>
              Ngày {index + 1}
            </button>
          ))}
        </div>
        <ol className="sample-stops" aria-live="polite" aria-atomic="true">
          {sample.days[day].map(([time, title]) => (
            <li key={title}><time>{time}</time><span>{title}</span></li>
          ))}
        </ol>
        <div className="sample-budget">
          <p>Ngân sách nhóm<strong>{request.budget_vnd.toLocaleString('vi-VN')} ₫</strong></p>
          <button className="landing-action" onClick={() => onStart(request)}>
            Dùng lịch mẫu này <ArrowRight size={17} />
          </button>
        </div>
        <p className="sample-hint">Bạn có thể chỉnh thông tin chuyến đi trước khi tạo lịch riêng.</p>
      </div>
    </article>
  );
}

export function LandingPage({ onStart }: LandingProps) {
  return (
    <>
      <section className="landing-intro" aria-labelledby="landing-title">
        <div className="landing-headline">
          <div className="landing-kicker"><Compass size={16} />Trợ lý lên lịch trình du lịch Việt Nam</div>
          <h1 id="landing-title">Khám phá Việt Nam<br /><em>theo nhịp của bạn.</em></h1>
          <p>Chọn điểm đến, số ngày và ngân sách. VietRoute giúp bạn sắp xếp từng chặng đi, thời gian dừng chân và chi phí dự kiến cho cả nhóm.</p>
          <div className="landing-actions">
            <button className="landing-action" onClick={() => onStart()}>
              Lên lịch trình ngay <ArrowUpRight size={19} />
            </button>
            <a className="landing-action landing-action--outline" href="#sample">
              Xem lịch mẫu <ArrowDown size={17} />
            </a>
          </div>
        </div>
        <TripPreview onStart={onStart} />
      </section>
      <Suspense fallback={null}>
        <LandingDetails onStart={() => onStart()} />
      </Suspense>
    </>
  );
}
