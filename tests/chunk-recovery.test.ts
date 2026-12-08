import { describe, expect, it } from 'vitest';
import {
  CHUNK_RECOVERY_BOOT_SCRIPT,
  isNextStaticAssetElement,
  isRecoverableChunkError,
} from '@/lib/chunk-recovery';

describe('chunk 加载失败与发版导出错配的自愈识别', () => {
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

  it('识别新旧分块混用导致的跨模块导出间接调用 TypeError（V8 / QQ WebView / WebKit JSC）', () => {
    expect(isRecoverableChunkError(new TypeError('(0 , T.s) is not a function'))).toBe(true);
    expect(isRecoverableChunkError(new TypeError('(0 , w.s) is not a function'))).toBe(true);
    expect(isRecoverableChunkError(new TypeError('(0,r.loadVocationalIndex) is not a function'))).toBe(true);
    expect(
      isRecoverableChunkError(
        new TypeError("(0, T.s) is not a function. (In '(0, T.s)()', '(0, T.s)' is undefined)"),
      ),
    ).toBe(true);
    expect(
      isRecoverableChunkError(new TypeError("undefined is not an object (evaluating '(0, w.s)')")),
    ).toBe(true);
  });

  it('仅识别 /_next/static/ 资源节点下载失败，忽略第三方埋点脚本', () => {
    expect(
      isNextStaticAssetElement({
        tagName: 'SCRIPT',
        src: 'https://zsb.wiki/_next/static/chunks/0bnpl_a3q5jid.js',
      }),
    ).toBe(true);
    expect(
      isNextStaticAssetElement({
        tagName: 'LINK',
        rel: 'stylesheet',
        href: 'https://zsb.wiki/_next/static/chunks/app.css',
      }),
    ).toBe(true);
    expect(
      isNextStaticAssetElement({
        tagName: 'SCRIPT',
        src: 'https://www.clarity.ms/tag/zmsi0atbu4',
      }),
    ).toBe(false);
  });

  it('不误判普通业务与网络运行时错误', () => {
    expect(isRecoverableChunkError(new TypeError('Failed to fetch'))).toBe(false);
    expect(isRecoverableChunkError(new TypeError('items.map is not a function'))).toBe(false);
    expect(isRecoverableChunkError(new TypeError('callback is not a function'))).toBe(false);
    expect(isRecoverableChunkError(null)).toBe(false);
    expect(isRecoverableChunkError('network down')).toBe(false);
  });

  it('首屏内联兜底脚本具备合法的原生 JS 语法与正则转义', () => {
    expect(() => new Function(CHUNK_RECOVERY_BOOT_SCRIPT)).not.toThrow();
  });
});
