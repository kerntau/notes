import { describe, expect, it } from 'vitest';
import { isRecoverableChunkError } from '@/lib/chunk-recovery';

describe('chunk 加载失败的自愈识别', () => {
  it('识别 Turbopack 模块工厂缺失', () => {
    const error = new Error(
      'Module 51458 was instantiated because it was required from module 14390, but the module factory is not available.',
    );
    expect(isRecoverableChunkError(error)).toBe(true);
  });

  it('识别经典 ChunkError 与动态导入失败', () => {
    const chunkError = new Error('Loading chunk 123 failed');
    chunkError.name = 'ChunkError';
    expect(isRecoverableChunkError(chunkError)).toBe(true);
    expect(isRecoverableChunkError(new Error('Failed to fetch dynamically imported module: /x.js'))).toBe(true);
  });

  it('不误判普通运行时错误', () => {
    expect(isRecoverableChunkError(new TypeError('Failed to fetch'))).toBe(false);
    expect(isRecoverableChunkError(null)).toBe(false);
    expect(isRecoverableChunkError('network down')).toBe(false);
  });
});
