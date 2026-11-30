'use client';

// 捕获未被 React 错误边界接住的 chunk / 模块加载失败，执行与错误页一致的自愈重载。

import { useEffect } from 'react';
import { clearRecoveryParam, isRecoverableChunkError, recoverFromChunkError } from '@/lib/chunk-recovery';

export function ChunkRecovery() {
  useEffect(() => {
    clearRecoveryParam();

    const handleError = (event: ErrorEvent) => {
      if (isRecoverableChunkError(event.error ?? event.message)) {
        void recoverFromChunkError();
      }
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      if (isRecoverableChunkError(event.reason)) {
        void recoverFromChunkError();
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return null;
}
