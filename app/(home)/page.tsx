import Link from 'next/link';
import { Countdown } from './countdown';

const entries = [
  {
    title: 'C 语言笔记',
    desc: '从变量类型到指针、结构体与文件操作，按章节循序整理。',
    href: '/docs/c-lang',
    tag: '8 章 · 17 篇',
  },
  {
    title: '内部题库',
    desc: '153 页纸质题库全文，含代码填空与改错、答案与解析。',
    href: '/docs/qbank',
    tag: '9 章 · 600+ 题',
  },
  {
    title: '历年真题',
    desc: '2025、2026 年湖北师范大学专升本 C 程序设计真题与答案。',
    href: '/docs/exam',
    tag: '2 套',
  },
];

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col overflow-x-hidden">
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-20 pb-12 text-center">
        <p className="mb-8 text-xs font-medium tracking-[0.25em] text-fd-muted-foreground">
          NOTES · 序记
        </p>

        <Countdown />

        <h1 className="mt-12 mb-4 max-w-full text-3xl font-bold leading-tight tracking-tight break-words sm:text-4xl">
          专升本 C 程序设计备考笔记
        </h1>
        <p className="mb-10 max-w-xl text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
          结构化、可检索的复习资料：知识点按章节拆解，题库与真题附参考答案。
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/docs"
            className="rounded-lg bg-fd-primary px-6 py-2.5 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
          >
            开始阅读
          </Link>
          <Link
            href="/docs/qbank"
            className="rounded-lg border bg-fd-card px-6 py-2.5 text-sm font-medium transition-colors hover:border-fd-primary/40"
          >
            题库
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl border-t px-6 pt-12 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className="group flex min-w-0 flex-col rounded-xl border bg-fd-card p-5 transition-colors hover:border-fd-primary/40"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{e.title}</h2>
                <span className="shrink-0 rounded-md bg-fd-muted px-1.5 py-0.5 text-[11px] text-fd-muted-foreground">
                  {e.tag}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-fd-muted-foreground">{e.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
