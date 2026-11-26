'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Box, Burger, Divider, Drawer, Group, Menu, Stack, Text, UnstyledButton,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  ArrowLeftRight, Building2, ChevronDown, Database, FileText, GraduationCap,
  LayoutDashboard, Link as LinkIcon, Search, ShieldCheck, TrendingUp,
} from 'lucide-react';

const primary = [
  { href: '/', label: '总览' },
  { href: '/explore', label: '数据探索' },
  { href: '/dashboard', label: '看板' },
  { href: '/schools', label: '院校' },
  { href: '/majors', label: '专业' },
  { href: '/compare', label: '对比' },
  { href: '/trends', label: '趋势' },
];

const more = [
  { href: '/policy', label: '年度政策', icon: FileText },
  { href: '/quality', label: '数据质量', icon: ShieldCheck },
  { href: '/sources', label: '来源清单', icon: LinkIcon },
  { href: '/transitions', label: '院校变迁', icon: ArrowLeftRight },
];

const mobileLinks = [
  ...primary.map((l) => ({ ...l, icon: l.href === '/' ? Search : l.href === '/dashboard' ? LayoutDashboard : l.href === '/schools' ? Building2 : l.href === '/majors' ? GraduationCap : l.href === '/compare' ? ArrowLeftRight : l.href === '/trends' ? TrendingUp : Database })),
  ...more,
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [opened, { open, close }] = useDisclosure(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Box
      component="header"
      style={{
        position: 'sticky', top: 0, zIndex: 50,
        borderBottom: '1px solid var(--c-border)',
        background: 'color-mix(in srgb, var(--c-card) 94%, transparent)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <div className="mx-auto flex h-[52px] w-full max-w-[1600px] items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md"
            style={{ background: 'var(--c-accent)', color: '#fff' }}
            aria-hidden
          >
            <Database size={15} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[14px] font-bold tracking-tight">湖北专升本数据站</span>
            <span className="mt-0.5 text-[10px] tracking-[0.12em] text-[var(--c-muted-fg)]">HUBEI ZSB · 2016—2026</span>
          </span>
        </Link>

        <nav className="ml-2 hidden min-w-0 flex-1 items-center gap-0.5 md:flex">
          {primary.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className="shrink-0 rounded-md px-2.5 py-1.5 text-[13px] transition-colors"
                style={{
                  background: active ? 'var(--c-muted)' : 'transparent',
                  color: active ? 'var(--c-fg)' : 'var(--c-muted-fg)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {l.label}
              </Link>
            );
          })}
          <Menu opened={menuOpen} onChange={setMenuOpen} position="bottom-start" width={180} shadow="md">
            <Menu.Target>
              <UnstyledButton
                className="flex shrink-0 items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[13px]"
                style={{
                  background: more.some((m) => isActive(pathname, m.href)) ? 'var(--c-muted)' : 'transparent',
                  color: more.some((m) => isActive(pathname, m.href)) ? 'var(--c-fg)' : 'var(--c-muted-fg)',
                }}
              >
                更多 <ChevronDown size={13} />
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              {more.map((m) => (
                <Menu.Item
                  key={m.href}
                  component={Link}
                  href={m.href}
                  leftSection={<m.icon size={14} />}
                  style={{ fontSize: 13 }}
                >
                  {m.label}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/explore"
            className="hidden rounded-md px-3 py-1.5 text-[12px] font-medium text-white sm:inline-flex"
            style={{ background: 'var(--c-accent)' }}
          >
            打开数据探索
          </Link>
          <Burger
            opened={opened}
            onClick={open}
            size="sm"
            className="md:hidden"
            aria-label="打开导航"
          />
        </div>
      </div>

      <Drawer opened={opened} onClose={close} title="导航" size="xs" padding="md">
        <Stack gap={2}>
          {mobileLinks.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <UnstyledButton
                key={l.href}
                component={Link}
                href={l.href}
                onClick={close}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-[13px]"
                style={{ background: active ? 'var(--c-muted)' : undefined, fontWeight: active ? 600 : 400 }}
              >
                <l.icon size={15} />
                {l.label}
              </UnstyledButton>
            );
          })}
          <Divider my={6} />
          <Text size="xs" c="dimmed">
            数据口径：计划数 ≠ 录取人数；缺失不按 0 计。
          </Text>
        </Stack>
      </Drawer>
    </Box>
  );
}
