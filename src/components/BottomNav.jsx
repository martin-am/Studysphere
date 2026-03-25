import { useNavigate, useLocation } from "react-router-dom";
import {
  Newspaper,
  Map,
  CirclePlus,
  Users,
  Search,
  UserRound,
} from "lucide-react";
import { useNotifications } from "../features/profile/hooks/useNotifications.jsx";
import "./BottomNav.css";

function isTabActive(pathname, tabPath) {
  if (tabPath === "/") return pathname === "/";
  return pathname === tabPath || pathname.startsWith(`${tabPath}/`);
}

const navTabs = [
  { path: "/feed", label: "Feed", Icon: Newspaper },
  { path: "/", label: "Map", Icon: Map },
  { path: "/create", label: "Post", Icon: CirclePlus },
  { path: "/groups", label: "Groups", Icon: Users },
  { path: "/spots", label: "Spots", Icon: Search },
  { path: "/profile", label: "Profile", Icon: UserRound },
];

export default function BottomNav({ isVisible = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadCount } = useNotifications();

  return (
    <nav className="bottom-nav" data-hidden={!isVisible} aria-label="Main navigation">
      <div className="bottom-nav__inner">
        {navTabs.map((tab) => {
          const active = isTabActive(location.pathname, tab.path);
          const { Icon } = tab;

          return (
            <button
              key={tab.path}
              type="button"
              className={`bottom-nav__item${active ? " bottom-nav__item--active" : ""}`}
              onClick={() => navigate(tab.path)}
              aria-current={active ? "page" : undefined}
            >
              <span className="bottom-nav__icon-wrap">
                <Icon
                  className="bottom-nav__icon"
                  size={22}
                  strokeWidth={2}
                  aria-hidden
                />
                {tab.label === "Profile" && unreadCount > 0 && (
                  <span className="bottom-nav__badge" aria-label={`${unreadCount} unread notifications`}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </span>
              <span className="bottom-nav__label">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
