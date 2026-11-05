import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from './shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: appName,
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
    links: [
      {
        text: '笔记',
        url: '/docs',
        active: 'nested-url',
      },
      {
        text: '题库',
        url: '/docs/qbank',
        active: 'nested-url',
      },
      {
        text: '真题',
        url: '/docs/exam',
        active: 'nested-url',
      },
    ],
  };
}
