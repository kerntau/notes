'use client';

import { useState } from 'react';
import { mediaUrl, withBase } from '@/lib/zsb/base-path';
import { campusSources } from '../campus-sources';

/** 实景图片只使用已核对的学校标识，图片失效时保留校徽和院校信息。 */
export function CampusImage({ id, name, thumbnail = false, original = false, priority }: {
  id: string; name: string; thumbnail?: boolean; original?: boolean; priority?: 'high' | 'auto';
}) {
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(false);
  if (!campusSources[id] || failed) return null;
  const useOriginal = original || full;
  return (
    <img src={useOriginal ? withBase('/images/campus/' + id + '.webp') : mediaUrl(id + (thumbnail ? '-thumb' : '-cover'))}
      alt={thumbnail ? '' : name + '校园实景'}
      loading={thumbnail && !priority ? 'lazy' : 'eager'} decoding="async" fetchPriority={priority ?? (thumbnail ? 'auto' : 'high')}
      className="campus-image" onError={() => useOriginal ? setFailed(true) : setFull(true)} />
  );
}
