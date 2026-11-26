import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { LogOut, PanelLeftClose, PanelLeftOpen, Settings } from "./AnimatedIcons";
import { THEME_LABELS } from "./ThemeSwitcher";
import { NAV_ITEMS, type NavItem, type ViewKey } from "../nav";
import { useAppData } from "../AppData";
import { fetchJSON } from "../api";
import { initials } from "../format";

/** One sidebar row. Hovering anywhere on the row (icon OR label text) plays
 * the icon's hover animation — the icon forwards its own onMouseEnter/
 * onMouseLeave here via onHoverHandlers, and this row relays whichever one
 * actually got hovered. */
function NavRow({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: (v: ViewKey) => void }) {
  const iconHover = useRef<{ onMouseEnter: (e: MouseEvent<HTMLElement>) => void; onMouseLeave: (e: MouseEvent<HTMLElement>) => void } | null>(
    null,
  );
  const handleEnter = (e: MouseEvent<HTMLElement>) => iconHover.current?.onMouseEnter(e);
  const handleLeave = (e: MouseEvent<HTMLElement>) => iconHover.current?.onMouseLeave(e);
  const icon = (
    <span className="nav-icon">
      <item.icon size={30} strokeWidth={2} onHoverHandlers={(h) => (iconHover.current = h)} />
    </span>
  );

  if (item.href) {
    return (
      <a className="nav-item" href={item.href} target="_blank" rel="noopener" title={item.label} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
        {icon}
        <span className="nav-label">{item.label}</span>
      </a>
    );
  }
  return (
    <button
      type="button"
      className={`nav-item${active ? " active" : ""}`}
      title={item.label}
      onClick={() => onNavigate(item.key)}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {icon}
      <span className="nav-label">{item.label}</span>
    </button>
  );
}

/** Rendered into document.body (not the sidebar's own DOM subtree) via a
 * portal — the sidebar is clipped/transformed at several breakpoints (the
 * mobile drawer slide, the overflow:hidden on its own box), which was
 * cutting off the old in-place popover. A portal sidesteps all of that: this
 * is a real viewport-centered, backdrop-dimmed modal regardless of where in
 * the sidebar it was triggered from. */
function ProfileModal({ onClose, onNavigate }: { onClose: () => void; onNavigate: (v: ViewKey) => void }) {
  const { tenant, currentTheme } = useAppData();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function logout() {
    await fetchJSON("/api/auth/logout", { method: "POST" }).catch(() => null);
    location.href = "/";
  }

  const name = tenant?.name || tenant?.email || "Signed in";
  const email = tenant?.email || "";
  const org = tenant?.orgName || "";

  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Account">
        <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <span className="profile-modal-avatar">{initials(name)}</span>
        <div className="profile-modal-name">{name}</div>
        {email && <div className="profile-modal-email">{email}</div>}
        <div className="profile-modal-rows">
          {org && (
            <div className="profile-modal-row">
              <span>Organization</span>
              <span>{org}</span>
            </div>
          )}
          <div className="profile-modal-row">
            <span>Design</span>
            <span>{THEME_LABELS[currentTheme] || currentTheme}</span>
          </div>
        </div>
        <div className="profile-modal-actions">
          <button
            type="button"
            className="profile-popover-item"
            onClick={() => {
              onClose();
              onNavigate("settings");
            }}
          >
            <Settings size={18} />
            Settings
          </button>
          <button type="button" className="profile-popover-item danger" onClick={logout}>
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Sidebar({
  view,
  onNavigate,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
}: {
  view: ViewKey;
  onNavigate: (v: ViewKey) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { tenant } = useAppData();
  const [profileOpen, setProfileOpen] = useState(false);
  const name = tenant?.name || tenant?.email || "Signed in";

  return (
    <>
      <div className={`sidebar-backdrop${mobileOpen ? " open" : ""}`} onClick={onCloseMobile} />
      <aside className={`sidebar${collapsed ? " collapsed" : ""}${mobileOpen ? " open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-logos">
            <img className="brand-light" src="/logo/logo-dark.png" alt="CEO Agent" />
            <img className="brand-dark" src="/logo/logo-light.png" alt="CEO Agent" />
          </div>
          <button type="button" className="sidebar-collapse-btn" onClick={onToggleCollapsed} title="Toggle sidebar">
            {collapsed ? <PanelLeftOpen size={30} /> : <PanelLeftClose size={30} />}
          </button>
        </div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavRow key={item.label} item={item} active={view === item.key} onNavigate={onNavigate} />
          ))}
        </nav>
        <button type="button" className="sidebar-user" onClick={() => setProfileOpen(true)} title="Account">
          <span className="sidebar-user-avatar">{initials(name)}</span>
          <span className="sidebar-user-text">
            <div className="sidebar-user-name">{name}</div>
            <div className="sidebar-user-sub">{tenant?.email || ""}</div>
          </span>
        </button>
      </aside>
      {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} onNavigate={onNavigate} />}
    </>
  );
}
