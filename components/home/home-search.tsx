'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Autocomplete } from '@mantine/core';
import { Search } from 'lucide-react';
import { loadMajorEntities, loadSchoolEntities } from '@/lib/bi/load';

type Option = { value: string; label: string };

export function HomeSearch() {
  const router = useRouter();
  const [schools, setSchools] = useState<Option[]>([]);
  const [majors, setMajors] = useState<Option[]>([]);
  const [value, setValue] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([loadSchoolEntities(), loadMajorEntities()])
      .then(([s, m]) => {
        if (!alive) return;
        setSchools(s.map((x) => ({
          value: `s|${x.id}|${x.name}`,
          label: `${x.name} · ${x.type ?? ''}${x.location ? ` · ${x.location}` : ''}`,
        })));
        setMajors(m.map((x) => ({
          value: `m|${x.id}|${x.name}`,
          label: `${x.name}${x.code ? `（${x.code}）` : ''} · ${x.schoolCount} 所院校`,
        })));
        setLoaded(true);
      })
      .catch(() => { if (alive) { setErr(true); setLoaded(true); } });
    return () => { alive = false; };
  }, []);

  const data = useMemo(() => [...schools, ...majors], [schools, majors]);

  return (
    <Autocomplete
      value={value}
      onChange={setValue}
      onOptionSubmit={(v) => {
        const [kind, id] = v.split('|');
        if (!id) return;
        router.push(kind === 's' ? `/schools/${id}` : `/majors/${id}`);
      }}
      data={data}
      placeholder={err ? '院校/专业载入失败，请刷新重试' : loaded ? '搜索院校或专业，例如：长江大学、护理学' : '正在载入院校与专业…'}
      leftSection={<Search size={16} />}
      size="md"
      limit={30}
      maxDropdownHeight={380}
      comboboxProps={{ withinPortal: true }}
      aria-label="搜索院校或专业"
      styles={{ input: { background: '#fff' } }}
    />
  );
}
