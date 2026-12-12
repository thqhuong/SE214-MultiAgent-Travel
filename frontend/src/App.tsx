import { lazy, Suspense } from 'react';
import { LandingPage } from './components/LandingPage';

const PlannerPage = lazy(() => import('./PlannerPage'));

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';

  if (path === '/') return <LandingPage />;

  if (path === '/planner') {
    return (
      <Suspense fallback={<div className="route-pending" role="status">Đang mở trình lập chuyến…</div>}>
        <PlannerPage />
      </Suspense>
    );
  }

  return (
    <main className="route-missing">
      <h1>Không tìm thấy trang</h1>
      <a className="route-button" href="/">Về trang chủ</a>
    </main>
  );
}
