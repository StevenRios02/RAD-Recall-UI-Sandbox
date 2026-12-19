export function DashboardThemeBootstrap() {
  return (
    <script dangerouslySetInnerHTML={{ __html: `(function(s){var t;try{t=localStorage.getItem("rad-recall-dashboard-theme")}catch(e){}s.parentElement.dataset.theme=t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"})(document.currentScript)` }} />
  );
}
