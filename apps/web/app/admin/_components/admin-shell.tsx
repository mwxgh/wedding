'use client';

import { useEffect } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  CalendarHeartIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  ClipboardListIcon,
  ExternalLinkIcon,
  GiftIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  type LucideIcon,
  MailIcon,
  MessageSquareHeartIcon,
  SettingsIcon,
} from 'lucide-react';

import type { WeddingInfo } from '@repo/types';
import { buttonVariants } from '@repo/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@repo/ui/components/dropdown-menu';
import { ModeToggle } from '@repo/ui/components/mode-toggle';
import { Separator } from '@repo/ui/components/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@repo/ui/components/sidebar';
import { cn } from '@repo/ui/lib/utils';

import { useAdminData, useAuth } from '../_lib/auth';
import { countdown } from '../_lib/wedding-day';

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

const GROUPS: { label: string; links: NavLink[] }[] = [
  {
    label: 'Chuẩn bị',
    links: [
      { href: '/admin', label: 'Tổng quan', icon: LayoutDashboardIcon },
      { href: '/admin/plan', label: 'Kế hoạch', icon: ClipboardListIcon },
      {
        href: '/admin/invitations',
        label: 'Thiệp mời & RSVP',
        icon: MailIcon,
      },
      {
        href: '/admin/events',
        label: 'Sự kiện & bàn tiệc',
        icon: CalendarHeartIcon,
      },
    ],
  },
  {
    label: 'Từ khách mời',
    links: [
      {
        href: '/admin/guestbook',
        label: 'Sổ lưu bút',
        icon: MessageSquareHeartIcon,
      },
      { href: '/admin/photos', label: 'Album ảnh', icon: ImagesIcon },
      { href: '/admin/gifts', label: 'Mừng cưới', icon: GiftIcon },
    ],
  },
  {
    label: 'Hệ thống',
    links: [{ href: '/admin/settings', label: 'Cài đặt', icon: SettingsIcon }],
  },
];

const LINKS = GROUPS.flatMap((g) => g.links);

/** The overview only on itself; other links also below their own path. */
function activeLink(pathname: string) {
  return LINKS.filter((l) =>
    l.href === '/admin'
      ? pathname === l.href
      : pathname === l.href || pathname.startsWith(`${l.href}/`),
  ).at(0);
}

/** Email in the session token, for the account menu (display only). */
function tokenEmail(token: string | null) {
  try {
    const part = token?.split('.')[1];
    if (!part) return '';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return (JSON.parse(json) as { email?: string }).email ?? '';
  } catch {
    return '';
  }
}

/** Sidebar head: the couple and the days left, the one live number of the product. */
function Couple() {
  const { data } = useAdminData<WeddingInfo | null>('/admin/wedding');
  const names =
    data?.groomName && data.brideName
      ? `${data.groomName} & ${data.brideName}`
      : 'Wedding Admin';
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          tooltip={names}
          render={<Link href="/admin" />}
        >
          <span
            aria-hidden
            className={`grid size-8 shrink-0 place-items-center rounded-lg
              bg-primary text-sm font-medium text-primary-foreground`}
          >
            {(data?.groomName?.at(0) ?? 'W') + (data?.brideName?.at(0) ?? '')}
          </span>
          <span className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate font-medium">{names}</span>
            <span
              className={`flex items-center gap-1.5 truncate text-xs
                text-muted-foreground`}
            >
              <span
                aria-hidden
                className="size-1.5 shrink-0 rounded-full bg-primary"
              />
              {data?.weddingDate
                ? countdown(data.weddingDate)
                : 'Bảng quản trị'}
            </span>
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function Account() {
  const { token, logout } = useAuth();
  const { isMobile } = useSidebar();
  const email = tokenEmail(token);
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={email || 'Tài khoản'}
                aria-label="Tài khoản"
              />
            }
          >
            <span
              aria-hidden
              className={`grid size-8 shrink-0 place-items-center rounded-lg
                bg-sidebar-accent text-sm font-medium`}
            >
              {email.at(0)?.toUpperCase() ?? 'A'}
            </span>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm">{email || 'Quản trị'}</span>
              <span className="truncate text-xs text-muted-foreground">
                Quản trị viên
              </span>
            </span>
            <ChevronsUpDownIcon aria-hidden className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? 'top' : 'right'}
            align="end"
            className="min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">
                {email || 'Quản trị'}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={<a href="/" target="_blank" rel="noreferrer" />}
            >
              <ExternalLinkIcon aria-hidden />
              Xem trang cưới
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={logout}>
              <LogOutIcon aria-hidden />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function Nav({ active }: { active: NavLink | undefined }) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <nav aria-label="Quản trị">
      {GROUPS.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.links.map((link) => {
                const Icon = link.icon;
                const current = link === active;
                return (
                  <SidebarMenuItem key={link.href}>
                    <SidebarMenuButton
                      isActive={current}
                      tooltip={link.label}
                      render={
                        <Link
                          href={link.href}
                          aria-current={current ? 'page' : undefined}
                          onClick={() => isMobile && setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon aria-hidden />
                      <span>{link.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </nav>
  );
}

/**
 * Admin layout: a full-height sidebar (couple, sections, account; collapses to
 * icons on desktop, a sheet on mobile) and a slim sticky bar (menu toggle,
 * where you are, the public site and the theme) above the page.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = activeLink(pathname);

  // Focus the page after a route change, for screen readers and keyboards
  useEffect(() => {
    document.getElementById('admin-main')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <SidebarProvider>
      <a
        href="#admin-main"
        className={`sr-only z-50 rounded-md bg-background px-3 py-2
          focus:not-sr-only focus:fixed focus:top-2 focus:left-2`}
      >
        Tới nội dung chính
      </a>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <Couple />
        </SidebarHeader>
        <SidebarContent>
          <Nav active={active} />
        </SidebarContent>
        <SidebarFooter>
          <Account />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header
          className={`sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2
            border-b bg-background/85 px-4 backdrop-blur-md md:px-6`}
        >
          <SidebarTrigger className="-ml-1" aria-label="Mở hoặc thu gọn menu" />
          <Separator orientation="vertical" className="mr-1 h-4!" />
          <nav aria-label="Vị trí" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-sm">
              <li className="text-muted-foreground max-sm:hidden">Quản trị</li>
              {active && (
                <>
                  <li aria-hidden className="max-sm:hidden">
                    <ChevronRightIcon className="size-3.5 text-muted-foreground" />
                  </li>
                  <li aria-current="page" className="truncate font-medium">
                    {active.label}
                  </li>
                </>
              )}
            </ol>
          </nav>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'text-muted-foreground max-sm:hidden',
            )}
          >
            <ExternalLinkIcon data-icon="inline-start" aria-hidden />
            Trang cưới
          </a>
          <ModeToggle />
        </header>
        <main
          id="admin-main"
          tabIndex={-1}
          className={`mx-auto w-full max-w-7xl min-w-0 px-4 py-6 outline-none
            md:px-8 md:py-8`}
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
