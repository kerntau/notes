'use client';

// 捕获未被 React 错误边界接住的 chunk 下载 404 或模块导出错配，执行与错误页一致的自愈重载。

import { useEffect } from 'react';
import {
  clearRecoveryParam,
  isNextStaticAssetElement,
  isRecoverableChunkError,
  recoverFromChunkError,
} from '@/lib/chunk-recovery';
import { withBase } from '@/lib/zsb/base-path';

export function ChunkRecovery() {
  useEffect(() => {
    clearRecoveryParam();

    // 浏览器注册时同步检查更新，不额外重复请求脚本。
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(withBase('/sw.js'), { scope: withBase('/'), updateViaCache: 'none' })
        .catch(() => { /* 禁用离线存储时继续通过网络访问。 */ });
    }

    const handleError = (event: Event) => {
      if (isNextStaticAssetElement(event.target)) {
        void recoverFromChunkError();
        return;
      }
      if (event instanceof ErrorEvent && isRecoverableChunkError(event.error ?? event.message)) {
        void recoverFromChunkError();
      }
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      if (isRecoverableChunkError(event.reason)) {
        void recoverFromChunkError();
      }
    };

    window.addEventListener('error', handleError, true);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError, true);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return null;
}
