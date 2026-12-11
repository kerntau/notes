'use client';

import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App as AntdApp, ConfigProvider, type ThemeConfig } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { ZsbProvider } from '@/lib/zsb/store';
import { ScrollLayerGuard } from '@/components/ui/scroll-layer-guard';

const THEME: ThemeConfig = {
  token: {
    colorPrimary: '#1c5bd6',
    colorInfo: '#1c5bd6',
    colorInfoBg: '#eef4ff',
    colorInfoBorder: '#c2d8ff',
    colorSuccess: '#0f8564',
    colorSuccessBg: '#edf9f4',
    colorSuccessBorder: '#a8e3cc',
    colorWarning: '#d46b17',
    colorWarningBg: '#fff8eb',
    colorWarningBorder: '#f7d299',
    colorError: '#cf342b',
    colorErrorBg: '#fdf2f2',
    colorErrorBorder: '#f6c2c0',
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
    linkDecoration: 'none',
    linkHoverDecoration: 'none',
    linkFocusDecoration: 'none',
    fontSize: 14,
    lineHeight: 1.6,
    fontFamily:
      "var(--font-inter), var(--font-noto-sc), 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
    fontFamilyCode:
      "var(--font-inter), var(--font-noto-sc), ui-sans-serif, system-ui, sans-serif",
    boxShadowSecondary:
      '0 8px 24px -6px rgba(15, 37, 66, 0.12), 0 2px 6px rgba(15, 37, 66, 0.05)',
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
      cellPaddingBlockSM: 8,
      cellPaddingInlineSM: 10,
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
      fontSize: 13,
      fontSizeSM: 12,
      fontSizeLG: 14,
    },
    Select: {
      optionFontSize: 13,
      optionPadding: '6px 10px',
      fontSize: 13,
      fontSizeSM: 12,
      fontSizeLG: 14,
    },
    Input: {
      fontSize: 13,
      fontSizeSM: 12,
      fontSizeLG: 14,
    },
    Button: {
      fontSize: 13,
      fontSizeSM: 12,
      fontSizeLG: 14,
    },
    Cascader: {
      fontSize: 13,
      fontSizeSM: 12,
      optionPadding: '6px 10px',
    },
    Tag: {
      borderRadiusSM: 4,
    },
    Collapse: {
      headerBg: '#f8fafc',
      contentBg: '#fbfcfe',
      headerPadding: '10px 14px',
      contentPadding: '12px 14px',
    },
    Alert: {
      defaultPadding: '9px 14px',
      borderRadiusLG: 8,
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
          <ScrollLayerGuard />
          <ZsbProvider>{children}</ZsbProvider>
        </AntdApp>
      </ConfigProvider>
    </AntdRegistry>
  );
}
