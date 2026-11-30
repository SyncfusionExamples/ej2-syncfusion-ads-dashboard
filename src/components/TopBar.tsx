import { AppBarComponent } from '@syncfusion/ej2-react-navigations';
import { DropDownButtonComponent } from '@syncfusion/ej2-react-splitbuttons';
import { ButtonComponent } from '@syncfusion/ej2-react-buttons';

const SECTIONS = ['Overview', 'Campaigns', 'Creatives', 'Alerts', 'Reports'];

export function TopBar({ alertCount, onExport }: { alertCount: number; onExport: () => void }) {
  return (
    <AppBarComponent colorMode="Light" cssClass="topbar page-pad" htmlAttributes={{ 'aria-label': 'Main' }}>
      <div className="topbar-inner">
      <div className="account">
        <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="1" y="1" width="22" height="22" rx="5" fill="currentColor" />
          <path d="M6 16 L10 11 L13.5 13.5 L18 7.5" stroke="var(--surface)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <DropDownButtonComponent
          cssClass="account-btn"
          content="Halden Outdoor"
          items={[{ text: 'Halden Outdoor' }, { text: 'Halden Outdoor EU' }, { text: 'Add an account' }]}
        />
      </div>

      <nav className="sections" aria-label="Sections">
        <ul>
          {SECTIONS.map((s) => (
            <li key={s}>
              <a href={'#' + s.toLowerCase()} aria-current={s === 'Overview' ? 'page' : undefined}>
                {s}
                {s === 'Alerts' && alertCount > 0 && (
                  <span className="count" aria-label={`${alertCount} open`}>
                    {alertCount}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="topbar-end">
        <span className="label updated">Updated 8 min ago</span>
        <ButtonComponent cssClass="e-outline" iconCss="e-icons e-export" onClick={onExport}>
          Export
        </ButtonComponent>
      </div>
      </div>
    </AppBarComponent>
  );
}
