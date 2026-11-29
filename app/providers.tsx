'use client';

import { useMemo } from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App as AntdApp, ConfigProvider, theme as antdTheme, type ThemeConfig } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { UiSettingsProvider, useUiSettings } from '@/lib/ui-settings';
import { ZsbProvider } from '@/lib/zsb/store';

function buildAntdTheme(isDark: boolean): ThemeConfig {
  const baseFont = 15;

  const sharedToken: NonNullable<ThemeConfig['token']> = {
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    fontSize: baseFont,
    lineHeight: 1.62,
    fontFamily:
      "var(--font-latin), 'PingFang SC', 'Hiragino Sans GB', var(--font-noto-sc), 'Microsoft YaHei', ui-sans-serif, system-ui, sans-serif",
    fontFamilyCode:
      "var(--font-num), var(--font-latin), 'PingFang SC', var(--font-noto-sc), ui-sans-serif, system-ui, sans-serif",
    motionEaseOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionEaseInOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionDurationFast: '0.14s',
    motionDurationMid: '0.22s',
    motionDurationSlow: '0.28s',
  };

  if (isDark) {
    return {
      algorithm: antdTheme.darkAlgorithm,
      token: {
        ...sharedToken,
        colorPrimary: '#5b93ff',
        colorInfo: '#5b93ff',
        colorInfoBg: 'rgba(91, 147, 255, 0.14)',
        colorInfoBgHover: 'rgba(91, 147, 255, 0.22)',
        colorInfoBorder: 'rgba(91, 147, 255, 0.34)',
        colorInfoBorderHover: 'rgba(91, 147, 255, 0.5)',
        colorSuccess: '#34d399',
        colorSuccessBg: 'rgba(52, 211, 153, 0.12)',
        colorSuccessBgHover: 'rgba(52, 211, 153, 0.2)',
        colorSuccessBorder: 'rgba(52, 211, 153, 0.34)',
        colorSuccessBorderHover: 'rgba(52, 211, 153, 0.5)',
        colorWarning: '#f59e0b',
        colorWarningBg: 'rgba(245, 158, 11, 0.12)',
        colorWarningBgHover: 'rgba(245, 158, 11, 0.2)',
        colorWarningBorder: 'rgba(245, 158, 11, 0.34)',
        colorWarningBorderHover: 'rgba(245, 158, 11, 0.5)',
        colorError: '#f87171',
        colorErrorBg: 'rgba(248, 113, 113, 0.12)',
        colorErrorBgHover: 'rgba(248, 113, 113, 0.2)',
        colorErrorBorder: 'rgba(248, 113, 113, 0.34)',
        colorErrorBorderHover: 'rgba(248, 113, 113, 0.5)',
        colorBgLayout: '#0b1120',
        colorBgContainer: '#111a2e',
        colorBgElevated: '#16223a',
        colorTextBase: '#eef3fb',
        colorText: '#eef3fb',
        colorTextSecondary: '#b7c5dc',
        colorTextTertiary: '#8598b5',
        colorBorder: '#31466d',
        colorBorderSecondary: '#20304d',
        boxShadowSecondary:
          '0 12px 32px -6px rgba(2, 6, 18, 0.65), 0 4px 10px rgba(2, 6, 18, 0.4)',
      },
      components: {
        Card: {
          borderRadiusLG: 8,
          headerHeight: 48,
          headerFontSize: 16,
          paddingLG: 20,
          colorBgContainer: '#111a2e',
          boxShadowTertiary: '0 1px 2px rgba(2, 6, 18, 0.25), 0 6px 16px -6px rgba(2, 6, 18, 0.35)',
        },
        Table: {
          colorBgContainer: '#111a2e',
          headerBg: '#16223a',
          headerColor: '#a6b6d0',
          headerSplitColor: 'transparent',
          rowHoverBg: '#182640',
          borderColor: '#20304d',
          cellPaddingBlockSM: 10,
          cellPaddingInlineSM: 12,
          cellFontSizeSM: 14,
        },
        Tabs: {
          itemColor: '#b7c5dc',
          itemHoverColor: '#7aaaff',
          itemSelectedColor: '#5b93ff',
          inkBarColor: '#5b93ff',
          horizontalMargin: '0 0 16px 0',
          titleFontSize: 15,
        },
        Segmented: {
          trackBg: '#19253f',
          itemSelectedBg: '#111a2e',
          itemSelectedColor: '#7aaaff',
          itemColor: '#b7c5dc',
          itemHoverColor: '#eef3fb',
          borderRadius: 6,
          borderRadiusSM: 4,
        },
        Alert: {
          defaultPadding: '10px 14px',
          withDescriptionPadding: '12px 16px',
          borderRadiusLG: 6,
          fontSize: 14,
          fontSizeIcon: 16,
        },
        Tag: {
          borderRadiusSM: 4,
          defaultBg: '#19253f',
          defaultColor: '#b7c5dc',
        },
        Collapse: {
          headerBg: '#16223a',
          contentBg: '#111a2e',
          headerPadding: '10px 14px',
          contentPadding: '12px 14px',
        },
        Breadcrumb: {
          fontSize: 13,
          itemColor: '#8598b5',
          lastItemColor: '#eef3fb',
          linkColor: '#8598b5',
          linkHoverColor: '#7aaaff',
        },
        Modal: {
          contentBg: '#111a2e',
          headerBg: '#111a2e',
        },
        Drawer: {
          colorBgElevated: '#111a2e',
        },
      },
    };
  }

  return {
    token: {
      ...sharedToken,
      colorPrimary: '#1c5bd6',
      colorInfo: '#1c5bd6',
      colorInfoBg: '#edf3fe',
      colorInfoBgHover: '#e0ebfd',
      colorInfoBorder: '#c5d8fb',
      colorInfoBorderHover: '#9ec0f8',
      colorSuccess: '#0f8564',
      colorSuccessBg: '#eef9f4',
      colorSuccessBgHover: '#e1f4ec',
      colorSuccessBorder: '#bfe6d6',
      colorSuccessBorderHover: '#96d8be',
      colorWarning: '#d46b17',
      colorWarningBg: '#fff8eb',
      colorWarningBgHover: '#feefd4',
      colorWarningBorder: '#f5d49c',
      colorWarningBorderHover: '#ecc074',
      colorError: '#cf342b',
      colorErrorBg: '#fdf0ef',
      colorErrorBgHover: '#fbe1df',
      colorErrorBorder: '#f5c2be',
      colorErrorBorderHover: '#eda09a',
      colorBgLayout: '#f4f6f9',
      colorBgContainer: '#ffffff',
      colorTextBase: '#141b29',
      colorText: '#141b29',
      colorTextSecondary: '#435066',
      colorTextTertiary: '#59667b',
      colorBorder: '#d7e0ec',
      colorBorderSecondary: '#e7edf5',
      boxShadowSecondary:
        '0 8px 24px -6px rgba(15, 37, 66, 0.12), 0 2px 6px rgba(15, 37, 66, 0.05)',
    },
    components: {
      Card: {
        borderRadiusLG: 8,
        headerHeight: 48,
        headerFontSize: 16,
        paddingLG: 20,
        boxShadowTertiary: '0 1px 2px rgba(15, 37, 66, 0.03), 0 4px 12px -6px rgba(15, 37, 66, 0.05)',
      },
      Table: {
        headerBg: '#f7f9fc',
        headerColor: '#5c6b82',
        headerSplitColor: 'transparent',
        rowHoverBg: '#f4f8ff',
        borderColor: '#edf1f7',
        cellPaddingBlockSM: 10,
        cellPaddingInlineSM: 12,
        cellFontSizeSM: 14,
      },
      Tabs: {
        itemColor: '#435066',
        itemHoverColor: '#1c5bd6',
        itemSelectedColor: '#1c5bd6',
        inkBarColor: '#1c5bd6',
        horizontalMargin: '0 0 16px 0',
        titleFontSize: 15,
      },
      Segmented: {
        trackBg: '#edf1f7',
        itemSelectedBg: '#ffffff',
        itemSelectedColor: '#1c5bd6',
        itemColor: '#435066',
        borderRadius: 6,
        borderRadiusSM: 4,
      },
      Alert: {
        defaultPadding: '10px 14px',
        withDescriptionPadding: '12px 16px',
        borderRadiusLG: 6,
        fontSize: 14,
        fontSizeIcon: 16,
      },
      Tag: {
        borderRadiusSM: 4,
        defaultBg: '#f4f6f9',
        defaultColor: '#435066',
      },
      Collapse: {
        headerBg: '#f8fafc',
        contentBg: '#fbfcfe',
        headerPadding: '10px 14px',
        contentPadding: '12px 14px',
      },
      Breadcrumb: {
        fontSize: 13,
        itemColor: '#59667b',
        lastItemColor: '#141b29',
        linkColor: '#59667b',
        linkHoverColor: '#1c5bd6',
      },
    },
  };
}

function AntdThemeBridge({ children }: { children: React.ReactNode }) {
  const { isDark, locale } = useUiSettings();
  const themeConfig = useMemo(() => buildAntdTheme(isDark), [isDark]);
  const antdLocale = locale === 'en' ? enUS : zhCN;

  return (
    <ConfigProvider locale={antdLocale} theme={themeConfig}>
      <AntdApp>
        <ZsbProvider>{children}</ZsbProvider>
      </AntdApp>
    </ConfigProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AntdRegistry layer>
      <UiSettingsProvider>
        <AntdThemeBridge>{children}</AntdThemeBridge>
      </UiSettingsProvider>
    </AntdRegistry>
  );
}
