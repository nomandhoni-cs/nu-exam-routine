import type { Routine, Department } from '@/data/types';
import { SITE } from '@/data/site';

// Eagerly import all routine JSON files.
const modules = import.meta.glob<{ default: Routine }>('@/data/routines/*.json', { eager: true });

export const allRoutines: Routine[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => {
    // Newest start date first; then by id.
    if (a.startDate !== b.startDate) return a.startDate < b.startDate ? 1 : -1;
    return a.id.localeCompare(b.id);
  });

export const publishedRoutines: Routine[] = allRoutines.filter((r) => r.status === 'published');

export function getRoutineById(id: string): Routine | undefined {
  return allRoutines.find((r) => r.id === id);
}

export function getFeaturedRoutine(): Routine {
  return (
    getRoutineById(SITE.featuredRoutineId) ||
    publishedRoutines[0] ||
    allRoutines[0]
  );
}

export function getRoutinePath(routine: Routine): string {
  return `/routine/${routine.program}/${routine.year}/${routine.session}/`;
}

export function getDepartmentPath(routine: Routine, dept: Department): string {
  return `/routine/${routine.program}/${routine.year}/${routine.session}/${dept.id}/`;
}

export function getRoutineOgPath(routine: Routine): string {
  return `/og/${routine.program}-${routine.year}-${routine.session}.png`;
}

export function getDepartmentOgPath(routine: Routine, dept: Department): string {
  return `/og/${routine.program}-${routine.year}-${routine.session}-${dept.id}.png`;
}

export function getDeptById(routine: Routine, id: string): Department | undefined {
  return routine.departments.find((d) => d.id === id);
}

export function getDefaultDept(routine: Routine): Department {
  return getDeptById(routine, SITE.defaultDepartmentId) || routine.departments[0];
}

export function formatExamDateLong(isoDate: string, timezone = 'Asia/Dhaka'): string {
  const d = new Date(`${isoDate}T00:00:00+06:00`);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatExamDateShort(isoDate: string, timezone = 'Asia/Dhaka'): { day: string; month: string; year: string; weekday: string } {
  const d = new Date(`${isoDate}T00:00:00+06:00`);
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, day: 'numeric' }).format(d);
  const month = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, month: 'short' }).format(d);
  const year = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, year: 'numeric' }).format(d);
  const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, weekday: 'long' }).format(d);
  return { day, month, year, weekday };
}

export function routineDateRangeLabel(routine: Routine): string {
  const s = formatExamDateShort(routine.startDate, routine.timezone);
  const e = formatExamDateShort(routine.endDate, routine.timezone);
  return `${s.day} ${s.month} ${s.year} to ${e.day} ${e.month} ${e.year}`;
}

export function getExamTitle(exam: { title?: string | null; code: string }, dept: Department): string {
  return exam.title || dept.name;
}

export function getRoutineKeywords(routine: Routine): string {
  const deptNames = routine.departments.map((d) => d.name);
  const deptNamesBn = routine.departments.map((d) => d.nameBn);
  return [
    `NU ${routine.programLabel} ${routine.yearLabel} Exam Routine ${routine.session}`,
    `National University ${routine.programLabel} ${routine.yearLabel} exam routine ${routine.session}`,
    `National University exam routine Bangladesh`,
    `NU exam routine ${routine.session}`,
    `NU ${routine.yearLabel} routine ${routine.session}`,
    `জাতীয় বিশ্ববিদ্যালয় ${routine.yearLabelBn} পরীক্ষার রুটিন ${routine.session}`,
    `জাতীয় বিশ্ববিদ্যালয় পরীক্ষার রুটিন`,
    `NU ${routine.programLabel.toLowerCase()} routine`,
    `${routine.programLabel} ${routine.yearLabel} routine Bangladesh`,
    ...deptNames.slice(0, 10).map((n) => `${n} ${routine.yearLabel} exam routine ${routine.session}`),
    ...deptNamesBn.slice(0, 6).map((n) => `${n} ${routine.yearLabelBn} রুটিন`),
  ].join(', ');
}

export function getDepartmentKeywords(routine: Routine, dept: Department): string {
  return [
    `${dept.name} ${routine.programLabel} ${routine.yearLabel} exam routine ${routine.session}`,
    `NU ${dept.name} routine ${routine.session}`,
    `${dept.name} exam routine National University`,
    `National University ${dept.name} ${routine.yearLabel} routine`,
    `জাতীয় বিশ্ববিদ্যালয় ${dept.nameBn} পরীক্ষার রুটিন`,
    `${dept.nameBn} ${routine.yearLabelBn} রুটিন ${routine.session}`,
    `NU ${dept.group} ${dept.name} routine`,
    `National University exam routine Bangladesh`,
    `${dept.name} exam date ${routine.session}`,
  ].join(', ');
}
