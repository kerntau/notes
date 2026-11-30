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
    borderRadius: 4,
    borderRadiusLG: 4,
    borderRadiusSM: 2,
    controlHeight: 36,
    controlHeightLG: 42,
    controlHeightSM: 30,
    fontSize: baseFont,
    fontSizeSM: 13,
    lineHeight: 1.55,
    fontFamily:
      "var(--font-latin), 'PingFang SC', 'Hiragino Sans GB', var(--font-noto-sc), 'Microsoft YaHei', ui-sans-serif, system-ui, sans-serif",
    fontFamilyCode:
      "ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace",
    motionEaseOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionEaseInOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionDurationFast: '0.12s',
    motionDurationMid: '0.18s',
    motionDurationSlow: '0.24s',
  };

  if (isDark) {
    return {
      algorithm: antdTheme.darkAlgorithm,
      token: {
        ...sharedToken,
        colorPrimary: '#7c93ff',
        colorInfo: '#7c93ff',
        colorInfoBg: 'rgba(124, 147, 255, 0.12)',
        colorInfoBgHover: 'rgba(124, 147, 255, 0.18)',
        colorInfoBorder: 'rgba(124, 147, 255, 0.36)',
        colorInfoBorderHover: 'rgba(124, 147, 255, 0.55)',
        colorSuccess: '#4ade9e',
        colorSuccessBg: 'rgba(74, 222, 158, 0.08)',
        colorSuccessBgHover: 'rgba(74, 222, 158, 0.14)',
        colorSuccessBorder: 'rgba(74, 222, 158, 0.36)',
        colorSuccessBorderHover: 'rgba(74, 222, 158, 0.55)',
        colorWarning: '#f0b429',
        colorWarningBg: 'rgba(240, 180, 41, 0.08)',
        colorWarningBgHover: 'rgba(240, 180, 41, 0.14)',
        colorWarningBorder: 'rgba(240, 180, 41, 0.36)',
        colorWarningBorderHover: 'rgba(240, 180, 41, 0.55)',
        colorError: '#f87171',
        colorErrorBg: 'rgba(248, 113, 113, 0.08)',
        colorErrorBgHover: 'rgba(248, 113, 113, 0.14)',
        colorErrorBorder: 'rgba(248, 113, 113, 0.36)',
        colorErrorBorderHover: 'rgba(248, 113, 113, 0.55)',
        colorBgLayout: '#0e0f11',
        colorBgContainer: '#1b1c20',
        colorBgElevated: '#1b1c20',
        colorTextBase: '#f4f4f2',
        colorText: '#f4f4f2',
        colorTextSecondary: '#a3a6ad',
        colorTextTertiary: '#8a8f98',
        colorBorder: '#3a3d42',
        colorBorderSecondary: '#2a2c30',
        boxShadow: 'none',
        boxShadowSecondary: '0 8px 24px rgba(0, 0, 0, 0.45)',
      },
      components: {
        Button: {
          primaryShadow: 'none',
          defaultShadow: 'none',
          dangerShadow: 'none',
          borderRadius: 4,
          borderRadiusSM: 2,
          borderRadiusLG: 4,
        },
        Card: {
          borderRadiusLG: 2,
          headerHeight: 48,
          headerFontSize: 17,
          paddingLG: 20,
          colorBgContainer: '#1b1c20',
          boxShadowTertiary: 'none',
        },
        Table: {
          colorBgContainer: '#1b1c20',
          headerBg: '#17181b',
          headerColor: '#a3a6ad',
          headerSplitColor: 'transparent',
          rowHoverBg: '#22242a',
          borderColor: '#2a2c30',
          cellPaddingBlockSM: 10,
          cellPaddingInlineSM: 12,
          cellFontSizeSM: 14,
        },
        Tabs: {
          itemColor: '#a3a6ad',
          itemHoverColor: '#f4f4f2',
          itemSelectedColor: '#7c93ff',
          inkBarColor: '#7c93ff',
          horizontalMargin: '0 0 16px 0',
          titleFontSize: 15,
        },
        Segmented: {
          trackBg: '#17181b',
          itemSelectedBg: '#1b1c20',
          itemSelectedColor: '#f4f4f2',
          itemColor: '#a3a6ad',
          itemHoverColor: '#f4f4f2',
          borderRadius: 4,
          borderRadiusSM: 2,
        },
        Alert: {
          defaultPadding: '10px 14px',
          withDescriptionPadding: '12px 16px',
          borderRadiusLG: 2,
          fontSize: 14,
          fontSizeIcon: 16,
        },
        Tag: {
          borderRadiusSM: 2,
          defaultBg: 'transparent',
          defaultColor: '#a3a6ad',
        },
        Collapse: {
          headerBg: '#17181b',
          contentBg: '#1b1c20',
          headerPadding: '10px 14px',
          contentPadding: '12px 14px',
          borderRadiusLG: 2,
        },
        Breadcrumb: {
          fontSize: 13,
          itemColor: '#8a8f98',
          lastItemColor: '#f4f4f2',
          linkColor: '#8a8f98',
          linkHoverColor: '#7c93ff',
        },
        Modal: {
          contentBg: '#1b1c20',
          headerBg: '#1b1c20',
          borderRadiusLG: 6,
        },
        Drawer: {
          colorBgElevated: '#1b1c20',
        },
      },
    };
  }

  return {
    token: {
      ...sharedToken,
      colorPrimary: '#2b4eff',
      colorInfo: '#2b4eff',
      colorInfoBg: '#f7f7f5',
      colorInfoBgHover: '#f0f0ec',
      colorInfoBorder: '#c9cbc7',
      colorInfoBorderHover: '#2b4eff',
      colorSuccess: '#0f7a5a',
      colorSuccessBg: '#f7f7f5',
      colorSuccessBgHover: '#f0f0ec',
      colorSuccessBorder: '#c9cbc7',
      colorSuccessBorderHover: '#0f7a5a',
      colorWarning: '#b45309',
      colorWarningBg: '#faf8f4',
      colorWarningBgHover: '#f0f0ec',
      colorWarningBorder: '#d7c8b4',
      colorWarningBorderHover: '#b45309',
      colorError: '#c8332b',
      colorErrorBg: '#faf6f6',
      colorErrorBgHover: '#f0f0ec',
      colorErrorBorder: '#e2c5c3',
      colorErrorBorderHover: '#c8332b',
      colorBgLayout: '#f7f7f5',
      colorBgContainer: '#ffffff',
      colorBgElevated: '#ffffff',
      colorTextBase: '#0e0f11',
      colorText: '#0e0f11',
      colorTextSecondary: '#5a5f66',
      colorTextTertiary: '#6b7078',
      colorBorder: '#c9cbc7',
      colorBorderSecondary: '#e3e4e2',
      boxShadow: 'none',
      boxShadowSecondary: '0 8px 24px rgba(14, 15, 17, 0.1)',
    },
    components: {
      Button: {
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
        borderRadius: 4,
        borderRadiusSM: 2,
        borderRadiusLG: 4,
      },
      Card: {
        borderRadiusLG: 2,
        headerHeight: 48,
        headerFontSize: 17,
        paddingLG: 20,
        boxShadowTertiary: 'none',
      },
      Table: {
        headerBg: '#f0f0ec',
        headerColor: '#5a5f66',
        headerSplitColor: 'transparent',
        rowHoverBg: '#f7f7f5',
        borderColor: '#e3e4e2',
        cellPaddingBlockSM: 10,
        cellPaddingInlineSM: 12,
        cellFontSizeSM: 14,
      },
      Tabs: {
        itemColor: '#5a5f66',
        itemHoverColor: '#0e0f11',
        itemSelectedColor: '#2b4eff',
        inkBarColor: '#2b4eff',
        horizontalMargin: '0 0 16px 0',
        titleFontSize: 15,
      },
      Segmented: {
        trackBg: '#f0f0ec',
        itemSelectedBg: '#ffffff',
        itemSelectedColor: '#0e0f11',
        itemColor: '#5a5f66',
        borderRadius: 4,
        borderRadiusSM: 2,
      },
      Alert: {
        defaultPadding: '10px 14px',
        withDescriptionPadding: '12px 16px',
        borderRadiusLG: 2,
        fontSize: 14,
        fontSizeIcon: 16,
      },
      Tag: {
        borderRadiusSM: 2,
        defaultBg: 'transparent',
        defaultColor: '#5a5f66',
      },
      Collapse: {
        headerBg: '#f0f0ec',
        contentBg: '#ffffff',
        headerPadding: '10px 14px',
        contentPadding: '12px 14px',
        borderRadiusLG: 2,
      },
      Breadcrumb: {
        fontSize: 13,
        itemColor: '#6b7078',
        lastItemColor: '#0e0f11',
        linkColor: '#6b7078',
        linkHoverColor: '#2b4eff',
      },
      Modal: {
        borderRadiusLG: 6,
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
