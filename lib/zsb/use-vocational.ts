'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadVocationalCatalog, loadVocationalIndex } from './data';
import type { VocationalCatalog, VocationalIndex } from './vocational';

type CatalogData = { catalog: VocationalCatalog; vocIndex: VocationalIndex };

/** 目录与索引必须同时就绪，避免请求失败时按残缺信息计算报考范围。 */
export function useVocational(enabled = true) {
  const [data, setData] = useState<CatalogData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled || data) return;
    let active = true;
    setError(null);
    Promise.all([loadVocationalCatalog(), loadVocationalIndex()])
      .then(([catalog, vocIndex]) => {
        if (active) setData({ catalog, vocIndex });
      })
      .catch(() => {
        if (active) setError('专科专业目录加载失败，暂时无法判断报考范围。请检查网络后重试。');
      });
    return () => { active = false; };
  }, [enabled, data, attempt]);

  return {
    catalog: data?.catalog ?? null,
    vocIndex: data?.vocIndex ?? null,
    error: enabled ? error : null,
    loading: enabled && !data && !error,
    retry,
  };
}
