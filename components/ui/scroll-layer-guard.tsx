'use client';

import { useEffect } from 'react';

const OVERLAY_SELECTOR =
  '.ant-select-dropdown, .ant-cascader-dropdown, .ant-dropdown, .ant-popover';

/** 查找浮层内部从事件源向上最近的可纵向滚动容器 */
function findScrollableAncestor(target: HTMLElement, boundary: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = target;
  while (node && node !== boundary.parentElement) {
    if (node.scrollHeight > node.clientHeight + 1) {
      const overflowY = window.getComputedStyle(node).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
        return node;
      }
    }
    if (node === boundary) break;
    node = node.parentElement;
  }
  return null;
}

/**
 * 全局浮层滚动层级守卫：
 * 拦截下拉菜单 / 联想弹层 / 级联菜单触顶、触底或内边距区域溢出的滚轮事件，
 * 避免在弹层内滚动时穿透带动背后的主页面一起滚动。
 */
export function ScrollLayerGuard() {
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!target) return;

      const overlay = target.closest(OVERLAY_SELECTOR) as HTMLElement | null;
      if (!overlay) return;

      const scrollable = findScrollableAncestor(target, overlay);
      if (!scrollable) {
        event.preventDefault();
        return;
      }

      const { scrollTop, scrollHeight, clientHeight } = scrollable;
      const atTop = scrollTop <= 0 && event.deltaY < 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && event.deltaY > 0;
      if (atTop || atBottom) {
        event.preventDefault();
      }
    };

    document.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      document.removeEventListener('wheel', onWheel);
    };
  }, []);

  return null;
}
