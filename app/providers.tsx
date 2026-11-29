'use client';

import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App as AntdApp, ConfigProvider, type ThemeConfig } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { ZsbProvider } from '@/lib/zsb/store';

const THEME: ThemeConfig = {
  token: {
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
    colorTextTertiary: '#707d92',
    colorBorder: '#d7e0ec',
    colorBorderSecondary: '#e7edf5',
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    fontSize: 14,
    lineHeight: 1.6,
    fontFamily:
      "var(--font-latin), 'PingFang SC', 'Hiragino Sans GB', var(--font-noto-sc), 'Microsoft YaHei', ui-sans-serif, system-ui, sans-serif",
    fontFamilyCode:
      "var(--font-num), var(--font-latin), 'PingFang SC', var(--font-noto-sc), ui-sans-serif, system-ui, sans-serif",
    boxShadowSecondary:
      '0 8px 24px -6px rgba(15, 37, 66, 0.12), 0 2px 6px rgba(15, 37, 66, 0.05)',
    motionEaseOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionEaseInOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    motionDurationFast: '0.14s',
    motionDurationMid: '0.22s',
    motionDurationSlow: '0.28s',
  },
  components: {
    Card: {
      borderRadiusLG: 8,
      headerHeight: 46,
      headerFontSize: 15,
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
      cellFontSizeSM: 13,
    },
    Tabs: {
      itemColor: '#435066',
      itemHoverColor: '#1c5bd6',
      itemSelectedColor: '#1c5bd6',
      inkBarColor: '#1c5bd6',
      horizontalMargin: '0 0 16px 0',
      titleFontSize: 14,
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
      defaultPadding: '9px 14px',
      withDescriptionPadding: '12px 16px',
      borderRadiusLG: 6,
      fontSize: 13,
      fontSizeIcon: 15,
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
      fontSize: 12,
      itemColor: '#707d92',
      lastItemColor: '#141b29',
      linkColor: '#707d92',
      linkHoverColor: '#1c5bd6',
    },
  },
};

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AntdRegistry layer>
      <ConfigProvider locale={zhCN} theme={THEME}>
        <AntdApp>
          <ZsbProvider>{children}</ZsbProvider>
        </AntdApp>
      </ConfigProvider>
    </AntdRegistry>
  );
}
