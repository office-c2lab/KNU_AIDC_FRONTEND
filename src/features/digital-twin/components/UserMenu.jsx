import { ChevronDown, ChevronRight, LogOut, UserRound, UserRoundCog } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { selectDemoAccount, useDemoSessionStore } from '../../../stores/demoSessionStore.js';
import { headerButtonStyle, panelTab } from './uiStyles.js';

const itemClass = `${panelTab} flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-[14px] font-medium`;

export default function UserMenu({ paths }) {
  const navigate = useNavigate();
  const account = useDemoSessionStore(selectDemoAccount);
  const leaveSession = useDemoSessionStore(state => state.leave);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const initialFocusRef = useRef(0);
  const closeNotifications = useDigitalTwinStore(state => state.setNotificationsOpen);

  useEffect(() => {
    if (!open) return;
    const closeOutside = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const frame = requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)');
      items?.[initialFocusRef.current === -1 ? items.length - 1 : 0]?.focus();
    });
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [open]);

  const showMenu = last => {
    initialFocusRef.current = last ? -1 : 0;
    closeNotifications(false);
    setOpen(true);
  };

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        aria-label="사용자 메뉴"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => (open ? setOpen(false) : showMenu(false))}
        onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            showMenu(event.key === 'ArrowUp');
          }
        }}
        className={`${headerButtonStyle} flex h-9 items-center gap-2 rounded-[7px] px-2.5 max-[700px]:gap-1 max-[700px]:px-1.5${open ? ' active' : ''}`}
      >
        <span className="grid size-[24px] place-items-center">
          <UserRound size={20} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="absolute top-[calc(100%+8px)] right-0 z-50 w-[280px] max-w-[calc(var(--app-viewport-width)_-_24px)] rounded-lg border border-[#355a75] bg-[#101a29] p-1 shadow-[0_8px_24px_#01071366]">
          <div
            id={`${menuId}-account`}
            className="flex items-center gap-3 border-b border-[#2a3c50] px-2.5 pt-2.5 pb-3.5"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-[#355a75] bg-[#172e41] text-[#a4d4ec]">
              <UserRound size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[18px] font-semibold text-[#edf6ff]">{account.name}</p>
                <p className="shrink-0 text-[14px] text-[#a4c7e2]">{account.role}</p>
              </div>
              <p className="mt-1 text-[14px] text-[#a4c7e2]">{account.username}</p>
            </div>
          </div>
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="사용자 메뉴"
            aria-describedby={`${menuId}-account`}
            className="grid gap-1 pt-3"
            onKeyDown={event => {
              const items = [
                ...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)'),
              ];
              const index = items.indexOf(document.activeElement);
              if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                event.preventDefault();
                const next =
                  event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? items.length - 1
                      : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) %
                        items.length;
                items[next]?.focus();
              } else if (event.key === 'Escape' || event.key === 'Tab') {
                if (event.key === 'Escape') event.preventDefault();
                setOpen(false);
                triggerRef.current?.focus();
              }
            }}
          >
            <Link
              role="menuitem"
              to={paths.profile}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              <UserRoundCog size={15} className="text-[#a8c9df]" aria-hidden="true" />
              내 정보
              <ChevronRight size={14} className="ml-auto text-[#9cb4cb]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              onClick={() => {
                setOpen(false);
                closeNotifications(false);
                leaveSession();
                navigate(paths.login, { replace: true });
              }}
            >
              <LogOut size={15} className="text-[#a8c9df]" aria-hidden="true" />
              로그아웃
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
