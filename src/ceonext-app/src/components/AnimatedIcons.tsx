import UseAnimations from "react-useanimations";
import home from "react-useanimations/lib/home";
import messageCircle from "react-useanimations/lib/messageCircle";
import users from "react-useanimations/lib/users";
import list from "react-useanimations/lib/list";
import briefcase from "react-useanimations/lib/briefcase";
import calendar from "react-useanimations/lib/calendar";
import bookOpen from "react-useanimations/lib/bookOpen";
import folder from "react-useanimations/lib/folder";
import globe from "react-useanimations/lib/globe";
import database from "react-useanimations/lib/database";
import fileText from "react-useanimations/lib/fileText";
import link from "react-useanimations/lib/link";
import tool from "react-useanimations/lib/tool";
import barChart from "react-useanimations/lib/barChart";
import settings from "react-useanimations/lib/settings";
import notification4 from "react-useanimations/lib/notification4";
import menu from "react-useanimations/lib/menu";
import moon from "react-useanimations/lib/moon";
import sun from "react-useanimations/lib/sun";
import circle from "react-useanimations/lib/circle";
import chevronsLeft from "react-useanimations/lib/chevronsLeft";
import chevronsRight from "react-useanimations/lib/chevronsRight";
import arrowUp from "react-useanimations/lib/arrowUp";
import logOut from "react-useanimations/lib/logOut";
import type { Animation, EventProps } from "react-useanimations";

type IconProps = {
  size?: number | string;
  strokeWidth?: number;
  /** Lets a wrapping element (e.g. the whole sidebar row, not just the icon
   * itself) trigger this icon's hover animation — see Sidebar.tsx's NavRow,
   * which forwards its own onMouseEnter/onMouseLeave to whatever this hands
   * back. Without it, the icon only animates when hovered directly. */
  onHoverHandlers?: (handlers: Pick<EventProps, "onMouseEnter" | "onMouseLeave">) => void;
};
function animated(animation: Animation) {
  return function AnimatedIcon({ size = 20, onHoverHandlers }: IconProps) {
    return (
      <UseAnimations
        animation={animation}
        size={size}
        interaction="hover"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
        render={
          onHoverHandlers
            ? (eventProps, animationProps) => {
                onHoverHandlers(eventProps);
                return <span {...animationProps} />;
              }
            : undefined
        }
      />
    );
  };
}
export const Home = animated(home);
export const MessageCircle = animated(messageCircle);
export const Users = animated(users);
export const ListChecks = animated(list);
export const Handshake = animated(briefcase);
export const CalendarDays = animated(calendar);
export const Calendar = animated(calendar);
export const BookOpen = animated(bookOpen);
export const FolderOpen = animated(folder);
export const Folder = animated(folder);
export const Globe = animated(globe);
export const Brain = animated(database);
export const FileText = animated(fileText);
export const PlugZap = animated(link);
export const Wrench = animated(tool);
export const ChartColumn = animated(barChart);
export const Settings = animated(settings);
export const Bell = animated(notification4);
export const Menu = animated(menu);
export const Moon = animated(moon);
export const Sun = animated(sun);
// Shown when expanded (clicking collapses it to the left) / when collapsed
// (clicking expands it back out to the right) — a directional chevron pair
// instead of one icon reused for both states.
export const PanelLeftClose = animated(chevronsLeft);
export const PanelLeftOpen = animated(chevronsRight);
// Distinct from the sidebar-collapse icon above — used for the "switch
// design" control (ceopro/ceounik/ceonext), not the sidebar collapse toggle
// or the light/dark mode toggle.
export const DesignSwitchIcon = animated(circle);
export const ArrowUp = animated(arrowUp);
export const LogOut = animated(logOut);
export type AnimatedIconType = ReturnType<typeof animated>;
