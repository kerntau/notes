'use client';

import { Tooltip as Primitive } from 'radix-ui';
import type { ReactElement, ReactNode } from 'react';

/** 补充显示完整文本及指标口径，关键说明仍在页面正文中提供。 */
export function Tooltip({ children, content }: { children: ReactElement; content: ReactNode }) {
  if (!content) return children;
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content sideOffset={6} collisionPadding={12}
          className="z-[80] max-w-[min(320px,85vw)] rounded-md bg-foreground px-3 py-2 text-xs leading-5 break-words text-background shadow-md">
          {content}
          <Primitive.Arrow className="fill-foreground" />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
